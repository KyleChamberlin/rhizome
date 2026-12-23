// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS, Pace } from '../site/beta/pace.ts';

const run = (pace: Pace, frames: number, ms: number, busy = true) => {
  let changes = 0;
  for (let i = 0; i < frames; i++) if (pace.note(ms, busy)) changes++;
  return changes;
};

test('a stall does not cost any sharpness, however long it lasts', () => {
  const pace = new Pace();
  for (const stall of [200, 900, 1400, 3000]) {
    run(pace, 20, 16.7);
    pace.note(stall, true);
    run(pace, 100, 16.7);
  }
  assert.equal(pace.level, 0);
});
test('a few slow frames among smooth ones change nothing', () => {
  const pace = new Pace();
  for (let i = 0; i < 400; i++) pace.note(i % 4 ? 16.7 : 120, true);
  assert.equal(pace.level, 0);
});
test('a browser that caps the frame rate keeps the full picture', () => {
  const pace = new Pace();
  run(pace, 2000, 33.3, false);
  assert.equal(pace.level, 0);
});
test('a graphics card that cannot keep up gets fewer pixels step by step, and the glow goes last', () => {
  const pace = new Pace(),
    seen = [pace.level];
  for (let i = 0; i < 1000; i++) if (pace.note(45, true)) seen.push(pace.level);
  assert.deepEqual(seen, [0, 1, 2, 3, 4]);
  const shares = LEVELS.map(({ share }) => share);
  assert.deepEqual(shares, shares.toSorted().toReversed());
  assert.deepEqual(
    LEVELS.map(({ glow }) => glow),
    [true, true, true, true, false],
  );
});
test('the full picture comes back when the card has room again', () => {
  const pace = new Pace();
  run(pace, 1000, 45);
  run(pace, 2000, 16.7);
  assert.equal(pace.level, 0);
});
test('a card that is only fast enough at a lower level does not flicker between two', () => {
  const pace = new Pace(),
    minute = () => {
      let changes = 0;
      for (let i = 0; i < 3600; i++) if (pace.note(pace.level ? 16.7 : 30, true)) changes++;
      return changes;
    };
  for (let i = 0; i < 4; i++) minute();
  for (let i = 0; i < 4; i++) assert(minute() <= 2);
});
