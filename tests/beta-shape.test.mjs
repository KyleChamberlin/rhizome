import assert from 'node:assert/strict';
import test from 'node:test';
import { change, KNOBS, shapeOf, withPrinter } from '../site/beta/shape.js';
import { plainWarnings } from '../site/beta/words.js';
import { DEFAULT, PRESETS, referencePlan } from '../site/model.js';

const start = shapeOf(DEFAULT);
const set = (shape, knob, value) => change(shape, knob, value, referencePlan);

test('the standard design starts untouched, in a pot that widens upwards', () => {
  assert.deepEqual(start.config, DEFAULT);
  assert(start.opening > DEFAULT.pot_bottom_d);
});
test('a measurement within reach is taken as it is', () => {
  const { shape, stopped } = set(start, 'floor', 164);
  assert.equal(shape.config.pot_bottom_d, 164);
  assert.equal(stopped, '');
});
test('a foot for a narrow opening passes through it with room to spare', () => {
  const { shape } = set(start, 'opening', 150);
  assert.equal(referencePlan(shape.config).dimensions.anchor_d, 147);
  assert.equal(set(shape, 'opening', 220).shape.config.anchor_d_override, 0);
});
test('widening the floor keeps the foot small enough for the opening', () => {
  const narrow = set(start, 'opening', 170).shape;
  const { shape } = set(narrow, 'floor', 210);
  assert.equal(referencePlan(shape.config).dimensions.anchor_d, 167);
});
test('climbing height is split into equal sections the printer can make', () => {
  const { shape } = set(start, 'height', 540);
  assert.deepEqual([shape.config.section_count, shape.config.section_length], [3, 180]);
  const small = withPrinter(shape, [180, 180, 180], referencePlan).shape;
  assert(small.config.section_length + 18 <= 180);
  assert(Math.abs(KNOBS.height.read(small) - 540) <= small.config.section_count);
});
test('a handle stops where the design would stop working, and says why', () => {
  const { shape, stopped } = set(start, 'floor', 40);
  assert.equal(shape.config.pot_bottom_d, 75);
  assert.match(stopped, /touch the side of the pot/);
  assert.match(set(start, 'soil', 10).stopped, /at least 6\.8 cm deep/);
});
test('a stick can be added, measured and left out', () => {
  assert.equal(set(start, 'stick', 0).shape.config.reinforcement, false);
  assert.match(set(start, 'stick', 45).stopped, /too thick/);
});
test('no pull on any handle ever leaves a design that cannot be made', () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (const preset of Object.values(PRESETS)) {
    let shape = shapeOf(preset);
    for (let i = 0; i < 400; i++) {
      const knobs = Object.keys(KNOBS);
      shape = set(shape, knobs[Math.floor(random() * knobs.length)], random() * 500).shape;
      assert.deepEqual(referencePlan(shape.config).errors, []);
    }
  }
});
test('a warning about the opening is not repeated to someone who measured it', () => {
  assert.deepEqual(plainWarnings(referencePlan(DEFAULT)), []);
  assert.match(plainWarnings(referencePlan({ ...DEFAULT, section_count: 5 })).join(), /heavy when wet/);
  assert.match(plainWarnings(referencePlan(PRESETS.test)).join(), /test prints/);
});
