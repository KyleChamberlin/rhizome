import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderPart } from '../site/cad-job.js';
import { DEFAULT, referencePlan, scadArgs } from '../site/model.js';
import { SIZE_TOLERANCE_MM } from '../site/stl.js';
import { createEngine, source } from './cad-engine.mjs';

const out = process.argv[2];
const config = {
  ...DEFAULT,
  pot_bottom_d: 164,
  soil_height: 112,
  section_length: 126,
  reservoir_height: 92,
  closed_back_deg: 90,
  organic_seed: 29,
};
const plan = referencePlan(config);
if (plan.errors.length) throw Error(plan.errors.join('; '));

for (const { id } of plan.parts) {
  const { bytes } = await renderPart(createEngine, source, config, id);
  writeFileSync(join(out, `${id}.stl`), bytes);
}
const parts = plan.parts.map(({ id, size }) => ({ id, size, args: scadArgs(config, id) }));
console.log(JSON.stringify({ tolerance: SIZE_TOLERANCE_MM, parts }));
