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
      'guide rest height=': dimensions.guide_rest,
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

test('the preview stands every piece where the CAD file does', async () => {
  const echo = await evaluate(DEFAULT, 'lid', 'echo(anchor_height, base_h, guide_rest, T);');
  const stated = sure(echo.match(/ECHO: ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)/)),
    [foot, base, rest, engaged] = [Number(stated[1]), Number(stated[2]), Number(stated[3]), Number(stated[4])];
  const { soil_height, section_length, section_count } = DEFAULT;
  assert.equal(foot + base, soil_height);
  for (const gap of [0, 26]) {
    const placed = placeParts(referencePlan(DEFAULT), gap);
    const turnedOver = (id: PartId): number[] =>
      placed.filter((part) => part.id === id && part.flipped).map(({ z }) => z);
    const rims = Array.from(
      { length: section_count },
      (_, i) => soil_height + (i + 1) * section_length + (i + 2) * gap,
    );
    assert.deepEqual(turnedOver('base'), [soil_height + gap]);
    assert.deepEqual(turnedOver('section'), rims);
    assert.deepEqual(
      turnedOver('rod_guide'),
      rims.map((rim) => rim - section_length + rest),
    );
    const tank = sure(placed.find(({ id }) => id === 'reservoir'));
    assert.deepEqual([tank.z, tank.flipped], [sure(rims.at(-1)) + gap - engaged, undefined]);
  }
});
test('a pole without a rod shows no guides', () =>
  assert(!placeParts(referencePlan(PRESETS.compact), 0).some((part) => part.id === 'rod_guide')));
