import assert from 'node:assert/strict';
import test from 'node:test';
import { budsOf, SPECIES, type SpeciesId } from '../site/beta/species.ts';
import { keysOf } from '../site/typed.ts';

const climbers = keysOf(SPECIES);
const biggestBelow = (id: SpeciesId, height: number) =>
  Math.max(...budsOf(id).flatMap(({ y, size }) => (y < height ? [size] : [])));

test('every plant grows bigger leaves on a taller pole', () => {
  for (const id of climbers) assert(biggestBelow(id, 200) > 1.5 * biggestBelow(id, 36), id);
});
test('the elephant ear and the monstera get huge at the top', () => {
  for (const id of ['giganteum', 'monstera'] as const) assert(biggestBelow(id, 200) > 30, id);
  assert(climbers.every((id) => biggestBelow(id, 200) <= biggestBelow('giganteum', 200)));
});
test('young leaves sit at the bottom and grown leaves at the top', () => {
  for (const id of climbers) {
    const ages = budsOf(id).map(({ age }) => age);
    assert.deepEqual(ages, ages.toSorted(), id);
    assert.deepEqual([ages[0], ages.at(-1)], [0, 2], id);
  }
});
