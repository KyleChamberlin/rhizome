import assert from 'node:assert/strict';
import test from 'node:test';
import { change, KNOBS, type KnobName, type Shape, shapeOf, withPrinter } from '../site/beta/shape.ts';
import { plainWarnings } from '../site/beta/words.ts';
import { DEFAULT, designFile, PRESETS, readDesign, referencePlan } from '../site/model.ts';
import { keysOf, sure } from '../site/typed.ts';

const start = shapeOf(DEFAULT);
const set = (shape: Shape, knob: KnobName, value: number) => change(shape, knob, value, referencePlan);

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
  assert.match(set(start, 'soil', 10).stopped, /at least 5\.6 cm deep/);
});
test('the pole starts near the edge, and can stand in the middle', () => {
  assert.equal(KNOBS.place.read(start), 1);
  const middle = set(start, 'place', 0).shape;
  assert.equal(referencePlan(middle.config).dimensions.anchor_x, 0);
  assert.deepEqual(set(middle, 'place', 1).shape.config, DEFAULT);
  assert.deepEqual(shapeOf(readDesign(designFile(middle.config))).config, middle.config);
  const { anchor_bias, ...earlier } = DEFAULT;
  assert.equal(anchor_bias, 1);
  assert.equal(readDesign({ schema_version: 1, cad_version: '0.5.0', config: earlier }).anchor_bias, 1);
});
test('near the edge or in the middle, the pole stays clear of the wall and the lip', () => {
  for (const floor of [80, 100, 140, 180, 260])
    for (const opening of [80, 120, 180, 300])
      for (const pole of [40, 65, 80])
        for (const place of [0, 1]) {
          const { config } = shapeOf({ ...DEFAULT, reinforcement: false, bed_x: 400, bed_y: 400, pole_d: pole });
          const pot = KNOBS.opening.write(KNOBS.floor.write({ config, opening }, floor), opening),
            { errors, dimensions } = referencePlan(KNOBS.place.write(pot, place).config);
          if (errors.length) continue;
          const room = Math.min(floor, opening) / 2 - dimensions.anchor_x - pole / 2;
          assert(room >= 5 - 1e-9, `${room} mm in a pot of ${floor}, ${opening} at the top`);
          assert(dimensions.anchor_d < Math.min(floor, opening));
        }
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
      const knobs = keysOf(KNOBS);
      shape = set(shape, sure(knobs[Math.floor(random() * knobs.length)]), random() * 500).shape;
      assert.deepEqual(referencePlan(shape.config).errors, []);
    }
  }
});
test('a warning about the opening is not repeated to someone who measured it', () => {
  assert.deepEqual(plainWarnings(referencePlan(DEFAULT)), []);
  assert.match(plainWarnings(referencePlan({ ...DEFAULT, section_count: 5 })).join(), /heavy when wet/);
  assert.match(plainWarnings(referencePlan(PRESETS.test)).join(), /test prints/);
});
