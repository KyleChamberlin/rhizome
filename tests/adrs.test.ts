import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

async function lint(t: TestContext, records: Record<string, number>) {
  const dir = await mkdtemp(join(tmpdir(), 'adrs-'));
  t.after(() => rm(dir, { recursive: true }));
  for (const [name, lines] of Object.entries(records)) await writeFile(join(dir, name), 'text\n'.repeat(lines));
  return spawnSync('mise', ['run', '--quiet', 'lint:adrs', dir], { encoding: 'utf8' });
}

test('decision records of up to 75 lines pass', async (t) => {
  const { status, stderr } = await lint(t, { '0001-a.md': 10, '0002-b.md': 75 });
  assert.deepEqual({ status, stderr }, { status: 0, stderr: '' });
});

test('every decision record over 75 lines is named', async (t) => {
  const { status, stderr } = await lint(t, { '0001-a.md': 76, '0002-b.md': 75, '0003-c.md': 90 });
  assert.equal(status, 1);
  assert.match(stderr, /0001-a\.md has 76 lines/);
  assert.match(stderr, /0003-c\.md has 90 lines/);
  assert.doesNotMatch(stderr, /0002-b/);
});
