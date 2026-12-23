import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { type TestContext, test } from 'node:test';

const BASELINE = 'comment-baseline.json';
const envOutsideGitHook = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

async function project(t: TestContext, files: Record<string, unknown>) {
  const dir = await mkdtemp(join(tmpdir(), 'comments-'));
  t.after(() => rm(dir, { recursive: true }));
  spawnSync('git', ['init', '--quiet', dir], { env: envOutsideGitHook });
  for (const [name, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), typeof text === 'string' ? text : JSON.stringify(text));
  }
  return {
    lint(...flags: string[]) {
      const { status, stdout, stderr } = spawnSync('mise', ['run', '--quiet', 'lint:comments', ...flags, dir], {
        encoding: 'utf8',
        env: envOutsideGitHook,
      });
      return { status, stdout, stderr };
    },
    baseline: async () => JSON.parse(await readFile(join(dir, BASELINE), 'utf8')),
  };
}

for (const [name, text] of [
  ['a.js', 'const a = 1; // tail\n/** doc */\nconst b = "// text";\n'],
  ['a.rs', '//! module\n/// item\nfn main() {}\n'],
  ['a.py', '"""module"""\ndef f():\n    """function"""\n    return "# text"\n'],
  ['a.css', '/* one */\na { color: red; /* two */ }\n'],
  ['a.html', '<!-- one -->\n<p>text</p>\n<script>\n// two\n</script>\n'],
  ['a.yaml', '# one\na: 1 # two\n'],
  ['task', '#!/usr/bin/env bash\n# one\necho "# text" # two\ncat <<E\n# text\nE\n'],
] as const)
  test(`comments are found by syntax in ${name}`, async (t) => {
    const { lint } = await project(t, { [name]: text });
    const { status, stderr } = lint();
    assert.equal(status, 1);
    assert.match(stderr, new RegExp(`${name}: 2 comments, 0 allowed`));
  });

test('shebangs, tool directives, licence headers and printed docstrings are not comments', async (t) => {
  const { lint } = await project(t, {
    task: '#!/usr/bin/env bash\n#MISE description="x"\n#USAGE flag "-x"\n# shellcheck disable=SC2034\nx=1\n',
    'task.js': '#!/usr/bin/env node\n//MISE description="x"\n// SPDX-License-Identifier: MIT\n',
    'lint.js': '// biome-ignore lint/suspicious/noDebugger: x\ndebugger;\n',
    'lib.rs': '//! SPDX-License-Identifier: MIT\n',
    'script.py': '# /// script\n# dependencies = []\n# ///\nimport os  # noqa: F401\n',
    'help.py': '"""Usage text."""\nprint(__doc__)\n',
  });
  assert.deepEqual(lint(), { status: 0, stdout: '', stderr: '' });
});

test('a count equal to the baseline passes', async (t) => {
  const { lint } = await project(t, { 'a.js': '// one\n', [BASELINE]: { 'a.js': 1 } });
  assert.deepEqual(lint(), { status: 0, stdout: '', stderr: '' });
});

test('more comments than allowed fail, name the line and say where the thought belongs', async (t) => {
  const { lint } = await project(t, { 'a.js': '// one\nlet a;\n// two\n', [BASELINE]: { 'a.js': 1 } });
  const { status, stderr } = lint();
  assert.equal(status, 1);
  assert.match(stderr, /a\.js: 2 comments, 1 allowed/);
  assert.match(stderr, /a\.js:3: \/\/ two/);
  for (const place of [/name/, /test/, /docs\/adr/, /docs\/issues/, /write-without-comments\/SKILL\.md/])
    assert.match(stderr, place);
});

test('fewer comments than allowed fail until the baseline is tightened', async (t) => {
  const { lint, baseline } = await project(t, { 'a.js': '// one\n', [BASELINE]: { 'a.js': 2, 'gone.js': 1 } });
  const { status, stderr } = lint();
  assert.equal(status, 1);
  assert.match(stderr, /a\.js: 1 comment, 2 allowed/);
  assert.match(stderr, /--tighten/);
  assert.equal(lint('--tighten').status, 0);
  assert.deepEqual(await baseline(), { 'a.js': 1 });
  assert.equal(lint().status, 0);
});

test('tightening never raises a number', async (t) => {
  const { lint, baseline } = await project(t, {
    'more.js': '// one\n// two\n',
    'new.js': '// one\n',
    'less.js': '',
    [BASELINE]: { 'more.js': 1, 'less.js': 1 },
  });
  assert.equal(lint('--tighten').status, 1);
  assert.deepEqual(await baseline(), { 'more.js': 1 });
});

test('every comment can be listed with its file, line and text', async (t) => {
  const { lint } = await project(t, { 'a.js': 'let a;\n/* one\n   two */\n', [BASELINE]: { 'a.js': 1 } });
  assert.deepEqual(lint('--list'), { status: 0, stdout: 'a.js:2: /* one two */\n', stderr: '' });
});
