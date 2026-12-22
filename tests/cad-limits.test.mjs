import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT, PRESETS, referencePlan } from '../site/model.js';
import { evaluate } from './cad-engine.mjs';

const limits = JSON.parse(await readFile(new URL('./dimension-limits.json', import.meta.url), 'utf8'));
for (const { limit, part, design, vary, accepted, refused } of limits)
  test(`planner and CAD file agree on the ${limit}`, async () => {
    const within = { ...DEFAULT, ...design, [vary]: accepted },
      beyond = { ...within, [vary]: refused };
    assert.deepEqual(referencePlan(within).errors, []);
    assert.notDeepEqual(referencePlan(beyond).errors, []);
    assert.doesNotMatch(await evaluate(within, part), /ERROR/);
    assert.match(await evaluate(beyond, part), /ERROR: Assertion/);
  });

for (const [name, design] of Object.entries(PRESETS))
  test(`planner and CAD file give the ${name} design the same dimensions`, async () => {
    const { dimensions, parts } = referencePlan(design);
    const echo = await evaluate(design, 'lid');
    const height = (id) => parts.find((part) => part.id === id).size[2];
    for (const [label, planned] of Object.entries({
      'anchor diameter=': dimensions.anchor_d,
      'offset=': dimensions.anchor_x,
      'base shoulder height=': dimensions.base_h,
      'thread engagement=': dimensions.thread_engagement,
      'anchor ': height('anchor'),
      'base ': height('base'),
      'section ': height('section'),
      'reservoir ': height('reservoir'),
      '(mL): ': dimensions.capacity_ml,
    })) {
      const stated = echo.split(label).slice(1).map(Number.parseFloat).find(Number.isFinite);
      assert(Math.abs(stated - planned) < 0.001, `${label}${stated}, planned ${planned}`);
    }
  });
