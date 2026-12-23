import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { type Config, DEFAULT, type Measurement, type PartId, PRESETS, referencePlan } from '../site/model.ts';
import { placeParts } from '../site/placement.ts';
import { sure } from '../site/typed.ts';
import { evaluate } from './cad-engine.ts';

const limits = JSON.parse(await readFile(new URL('./dimension-limits.json', import.meta.url), 'utf8')) as {
  limit: string;
  part: string;
  design: Partial<Config>;
  vary: Measurement;
  accepted: number;
  refused: number;
}[];
for (const { limit, part, design, vary, accepted, refused } of limits)
  test(`planner and CAD file agree on the ${limit}`, async () => {
    const within = { ...DEFAULT, ...design, [vary]: accepted },
      beyond = { ...within, [vary]: refused };
    assert.deepEqual(referencePlan(within).errors, []);
    assert.notDeepEqual(referencePlan(beyond).errors, []);
    assert.doesNotMatch(await evaluate(within, part), /ERROR/);
    assert.match(await evaluate(beyond, part), /ERROR: Assertion/);
  });

for (const [name, design] of Object.entries({ ...PRESETS, centred: { ...DEFAULT, anchor_bias: 0 } }))
  test(`planner and CAD file give the ${name} design the same dimensions`, async () => {
    const { dimensions, parts } = referencePlan(design);
    const echo = await evaluate(design, 'lid');
    assert.doesNotMatch(echo, /WARNING/);
    const height = (id: PartId) => sure(parts.find((part) => part.id === id)).size[2];
    for (const [label, planned] of Object.entries({
      'anchor diameter=': dimensions.anchor_d,
      'offset=': dimensions.anchor_x,
      'base shoulder height=': dimensions.base_h,
      'connector engagement=': dimensions.connector_engagement,
      'guide seat depth=': dimensions.guide_seat_depth,
      'anchor ': height('anchor'),
      'base ': height('base'),
      'section ': height('section'),
      'reservoir ': height('reservoir'),
      'chamber (mL): ': dimensions.capacity_ml,
      'usable (mL): ': dimensions.usable_ml,
    })) {
      const stated = echo.split(label).slice(1).map(Number.parseFloat).find(Number.isFinite);
      assert(stated !== undefined && Math.abs(stated - planned) < 0.001, `${label}${stated}, planned ${planned}`);
    }
  });

test('the preview rests the base on the anchor and every rod guide in its seat', async () => {
  const echo = await evaluate(DEFAULT, 'lid', 'echo(anchor_height, section_length+T-guide_seat_depth);');
  const [shoulder, seat] = sure(echo.match(/ECHO: ([\d.]+), ([\d.]+)/))
    .slice(1)
    .map(Number);
  for (const gap of [0, 26]) {
    const placed = placeParts(referencePlan(DEFAULT), gap);
    const heights = (id: PartId) => placed.filter((part) => part.id === id).map((part) => part.z);
    assert.deepEqual(heights('base'), [sure(shoulder) + gap]);
    assert.equal(heights('rod_guide').length, DEFAULT.section_count);
    for (const [i, z] of heights('rod_guide').entries())
      assert(Math.abs(z - sure(heights('section')[i]) - sure(seat)) < 0.001, `guide ${i + 1} at ${z}`);
  }
});
test('a pole without a rod shows no guides', () =>
  assert(!placeParts(referencePlan(PRESETS.compact), 0).some((part) => part.id === 'rod_guide')));
