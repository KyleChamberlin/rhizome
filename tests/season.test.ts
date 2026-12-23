import assert from 'node:assert/strict';
import test from 'node:test';
import { isFestive } from '../site/beta/season.ts';

test('the winter dress is worn from the first of November to the last of December', () => {
  for (const [day, festive] of [
    [new Date(2026, 9, 31, 23, 59, 59), false],
    [new Date(2026, 10, 1), true],
    [new Date(2026, 11, 31, 23, 59, 59), true],
    [new Date(2027, 0, 1), false],
    [new Date(2027, 6, 15), false],
    [new Date(2030, 11, 25), true],
  ] as const)
    assert.equal(isFestive(day), festive, day.toString());
});
