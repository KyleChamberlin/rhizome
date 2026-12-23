import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

async function lint(t: TestContext, source: string) {
  const dir = await mkdtemp(join(tmpdir(), 'scad-'));
  t.after(() => rm(dir, { recursive: true }));
  await writeFile(join(dir, 'part.scad'), source);
  return spawnSync('mise', ['run', '--quiet', 'lint:scad', dir], { encoding: 'utf8' });
}

test('OpenSCAD in the house style passes: lower-case parameters, no docstrings, no braces around one child', async (t) => {
  const { status, stdout, stderr } = await lint(
    t,
    'width = 2;\nmodule peg() { translate([0,0,1]) cube(width); }\npeg();\n',
  );
  assert.deepEqual({ status, stdout, stderr }, { status: 0, stdout: '', stderr: '' });
});

for (const [name, source, finding] of [
  ['a syntax error', 'cube(1)\nsphere(2);;\nmodule {\n', /part\.scad:1:1: F0001/],
  [
    'an unknown name in a branch that never runs',
    'if (false) cube(height);\n',
    /part\.scad:1:17: E2001: Variable `height`/,
  ],
  ['an unused variable', 'module peg() { spare = 3; cube(1); }\npeg();\n', /part\.scad:1:16: W2007: Variable `spare`/],
  ['a leftover debug modifier', '#cube(1);\n', /part\.scad:1:1: I0003/],
] as const)
  test(`OpenSCAD lint reports ${name}`, async (t) => {
    const { status, stderr } = await lint(t, source);
    assert.equal(status, 1);
    assert.match(stderr, finding);
  });
