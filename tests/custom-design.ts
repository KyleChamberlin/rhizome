import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderPart } from '../site/cad-job.ts';
import { DEFAULT, PRESETS, referencePlan, type Size, scadArgs } from '../site/model.ts';
import { SIZE_TOLERANCE_MM } from '../site/stl.ts';
import { sure } from '../site/typed.ts';
import { createEngine, source } from './cad-engine.ts';

const out = sure(process.argv[2], 'The output folder');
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
  roots: { ...DEFAULT, wall_pattern: 1 },
  'airy-roots': { ...PRESETS.large, wall_pattern: 1, gap_width: 35, branch_width: 3, closed_back_deg: 198 },
  'small-roots': { ...PRESETS.small, wall_pattern: 1, gap_width: 10, branch_width: 8, organic_seed: 291 },
  closed: { ...DEFAULT, section_length: 100, closed_back_deg: 360 },
};
const parts: { file: string; size: Size; args: string[] }[] = [];
for (const [name, config] of Object.entries({ ...designs, ...sections })) {
  const plan = referencePlan(config);
  if (plan.errors.length) throw Error(plan.errors.join('; '));
  for (const { id, size } of plan.parts) {
    if (name in sections && id !== 'section') continue;
    const file = `${name}-${id}.stl`;
    writeFileSync(join(out, file), (await renderPart(createEngine, source, config, id)).bytes);
    parts.push({ file, size, args: scadArgs(config, id) });
  }
}
console.log(JSON.stringify({ tolerance: SIZE_TOLERANCE_MM, parts }));
