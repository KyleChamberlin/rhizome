import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderPart } from '../site/cad-job.ts';
import { DEFAULT, PRESETS, referencePlan } from '../site/model.ts';
import { placeParts } from '../site/placement.ts';
import { sure } from '../site/typed.ts';
import { createEngine, source } from './cad-engine.ts';

const out = sure(process.argv[2], 'The output folder');
const short = { section_length: 60, section_count: 1 };
const poles = {
  'standard with a stick': { ...DEFAULT, ...short },
  'standard without a stick': { ...DEFAULT, ...short, reinforcement: false },
  'thickest stick': { ...DEFAULT, ...short, rod_d: 35.8 },
  'shallow pot': { ...DEFAULT, ...short, soil_height: 56 },
  small: { ...PRESETS.small, ...short },
  'small with a stick': { ...PRESETS.small, ...short, reinforcement: true },
  smallest: PRESETS.test,
  large: { ...PRESETS.large, ...short },
  'in the middle with a stick': { ...DEFAULT, ...short, anchor_bias: 0 },
  'in the middle with the thickest stick': { ...DEFAULT, ...short, anchor_bias: 0, rod_d: 35.8 },
  'in the middle without a stick': { ...DEFAULT, ...short, anchor_bias: 0, reinforcement: false },
  'hardly off the middle': { ...DEFAULT, ...short, pot_bottom_d: 100 },
};
const rendered = await Promise.all(
  Object.entries(poles).map(async ([name, config], i) => {
    const plan = referencePlan(config);
    if (plan.errors.length) throw Error(`${name}: ${plan.errors.join('; ')}`);
    const parts: { file: string; x: number; z: number; flipped: boolean }[] = [];
    for (const { id, x, z, flipped = false } of placeParts(plan, 0)) {
      if (!['anchor', 'base', 'section', 'rod_guide'].includes(id)) continue;
      const file = `${i}-${id}.stl`;
      writeFileSync(join(out, file), (await renderPart(createEngine, source, config, id)).bytes);
      parts.push({ file, x, z, flipped });
    }
    const { anchor_d, anchor_x } = plan.dimensions;
    const { pole_d, soil_height, pot_bottom_d, section_length, reinforcement, rod_d } = plan.config;
    const top = soil_height + section_length;
    return {
      name,
      parts,
      anchor_d,
      anchor_x,
      pole_d,
      soil_height,
      pot_bottom_d,
      top,
      rod_d: reinforcement ? rod_d : 0,
    };
  }),
);
console.log(JSON.stringify(rendered));
