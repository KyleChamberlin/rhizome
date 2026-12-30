import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  crashedLately,
  forgetLast,
  keepLast,
  lastDesign,
  rememberCrash,
  removePole,
  savedPoles,
  savePole,
} from '../site/beta/saved.ts';
import { additions, change, extend, type KnobName, type Shape, shapeOf } from '../site/beta/shape.ts';
import { DEFAULT, referencePlan } from '../site/model.ts';
import { sure } from '../site/typed.ts';

const everything = { plant: true, pot: true, soil: true };
const owned = { ...DEFAULT, section_length: 150 };
const start = shapeOf(owned);
const add = (shape: Shape, knob: KnobName, value: number) => extend(shape, owned, knob, value, referencePlan);
const pieces = ({ config }: Shape) =>
  Object.fromEntries(additions(referencePlan(config), owned).parts.map(({ id, qty }) => [id, qty]));

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
});

test('a printed pole grows by whole sections of the length it already has', () => {
  const { shape, stopped } = add(start, 'height', 590);
  assert.deepEqual([shape.config.section_count, shape.config.section_length, stopped], [4, 150, '']);
  assert.deepEqual(pieces(shape), { section: 2, rod_guide: 2 });
});
test('a printed pole never loses sections', () => {
  const { shape, stopped } = add(start, 'height', 150);
  assert.equal(shape.config.section_count, 2);
  assert.match(stopped, /only get taller/);
});
test('a bigger tank is the only new piece', () => {
  assert.deepEqual(pieces(add(start, 'water', 140).shape), { reservoir: 1 });
  assert.deepEqual(pieces(start), {});
});
test('without a stick there are no stick guides to add', () => {
  const bare = { ...owned, reinforcement: false },
    { shape } = extend(shapeOf(bare), bare, 'height', 450, referencePlan);
  assert.deepEqual(
    additions(referencePlan(shape.config), bare).parts.map(({ id }) => id),
    ['section'],
  );
});
test('nothing that decides the fit can change on a printed pole', () => {
  for (const knob of ['pole', 'floor', 'soil', 'stick', 'pattern', 'back', 'wall', 'space', 'support'] as const)
    assert.deepEqual(add(start, knob, 80).shape, start);
});

const look = { plant: 'pothos', opening: 200, filament: '#8b5a8c', glaze: 2 };
test('a saved pole comes back with its measurements and its looks', () => {
  assert.equal(savePole('Kitchen', change(start, 'floor', 160, referencePlan).shape.config, look), true);
  const [saved] = savedPoles();
  const pole = sure(saved);
  assert.equal(pole.name, 'Kitchen');
  assert.equal(sure(pole.config).pot_bottom_d, 160);
  assert.deepEqual(pole.look, look);
});
test('saving under the same name replaces, and the newest comes first', () => {
  savePole('Kitchen', DEFAULT, look);
  savePole('Bath', DEFAULT, look);
  savePole('Kitchen', owned, look);
  assert.deepEqual(
    savedPoles().map(({ name, config }) => [name, sure(config).section_length]),
    [
      ['Kitchen', 150],
      ['Bath', 180],
    ],
  );
  removePole('Kitchen');
  assert.deepEqual(
    savedPoles().map(({ name }) => name),
    ['Bath'],
  );
});
test('a pole from another version is kept but cannot be added to', () => {
  savePole('Old', DEFAULT, look);
  for (const [key, value] of kept) kept.set(key, value.replace(/"cad_version":"[^"]+"/, '"cad_version":"0.1.0"'));
  assert.deepEqual([sure(savedPoles()[0]).name, sure(savedPoles()[0]).config], ['Old', null]);
  savePole('New', DEFAULT, look);
  assert.equal(savedPoles().length, 2);
});
test('a pole printed with an earlier lock can be opened, not added to', () => {
  savePole('Earlier', owned, look);
  keepLast({ config: owned, look, shown: everything, adding: { name: 'Earlier', config: owned } });
  assert.equal(sure(savedPoles()[0]).growable, true);
  for (const [key, value] of kept) kept.set(key, value.replace(/"cad_version":"[^"]+"/g, '"cad_version":"0.7.0"'));
  const [earlier] = savedPoles();
  assert.deepEqual([sure(earlier).config, sure(earlier).growable], [owned, false]);
  assert.equal(sure(lastDesign()).adding, null);
});
test('a graphics card that crashed is treated gently for a day, and another one is not', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: 0 });
  rememberCrash('PowerVR');
  assert.deepEqual([crashedLately('PowerVR'), crashedLately('Apple')], [true, false]);
  context.mock.timers.tick(25 * 60 * 60 * 1000);
  assert.equal(crashedLately('PowerVR'), false);
});
test('a browser that refuses to store says so', () => {
  localStorage.setItem = () => {
    throw Error('full');
  };
  assert.equal(savePole('Kitchen', DEFAULT, look), false);
});
test('the last design comes back whole, also while adding to a pole', () => {
  assert.equal(lastDesign(), null);
  const shown = { plant: true, pot: false, soil: false };
  keepLast({ config: DEFAULT, look, shown });
  assert.deepEqual(lastDesign(), { config: { ...DEFAULT }, look, shown, adding: null });
  keepLast({ config: { ...owned, section_count: 3 }, look, shown, adding: { name: 'Kitchen', config: owned } });
  assert.deepEqual(sure(lastDesign()).adding, { name: 'Kitchen', config: owned });
  forgetLast();
  assert.equal(lastDesign(), null);
});
test('a last design that cannot be read is no design', () => {
  keepLast({ config: DEFAULT, look, shown: everything });
  for (const [key, value] of kept) kept.set(key, value.replace(/"cad_version":"[^"]+"/, '"cad_version":"0.1.0"'));
  assert.equal(lastDesign(), null);
});
