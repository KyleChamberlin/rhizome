import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderPart } from '../site/cad-job.js';
import { DEFAULT, PRESETS, referencePlan, scadArgs } from '../site/model.js';
import { SIZE_TOLERANCE_MM } from '../site/stl.js';
import { createEngine, source } from './cad-engine.mjs';

const out = process.argv[2];
const designs = {
  custom: {
    ...DEFAULT,
    pot_bottom_d: 164,
    soil_height: 112,
    section_length: 126,
    reservoir_height: 92,
    closed_back_deg: 90,
    organic_seed: 29,
  },
  smallest: PRESETS.test,
  small: { ...PRESETS.small, reinforcement: true },
  middle: { ...PRESETS.compact, anchor_bias: 0 },
};
const sections = {
  mixed: { ...DEFAULT, section_length: 150, leaf_shape: 8 },
  monstera: { ...PRESETS.large, leaf_shape: 1 },
  heart: { ...PRESETS.test, leaf_shape: 6 },
};
const parts = [];
for (const [name, config] of Object.entries({ ...designs, ...sections })) {
  const plan = referencePlan(config);
  if (plan.errors.length) throw Error(plan.errors.join('; '));
  for (const { id, size } of plan.parts) {
    if (sections[name] && id !== 'section') continue;
    const file = `${name}-${id}.stl`;
    writeFileSync(join(out, file), (await renderPart(createEngine, source, config, id)).bytes);
    parts.push({ file, size, args: scadArgs(config, id) });
  }
}
console.log(JSON.stringify({ tolerance: SIZE_TOLERANCE_MM, parts }));
