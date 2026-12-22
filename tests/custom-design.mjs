// Render a non-stock design with the browser's own CAD code path under Node.
// Usage: node tests/custom-design.mjs OUT_DIR
// Writes OUT_DIR/<part>.stl and prints the plan plus the native OpenSCAD arguments.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import createOpenSCAD from '@lofcz/openscad-wasm';
import { renderPart } from '../site/cad-job.js';
import { DEFAULT, referencePlan, scadArgs } from '../site/model.js';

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

// Node cannot fetch file:// URLs, so hand the engine its binary directly.
const wasm = readFileSync(new URL('openscad.wasm', import.meta.resolve('@lofcz/openscad-wasm')));
const create = (options) =>
  createOpenSCAD({
    ...options,
    instantiateWasm(imports, done) {
      WebAssembly.instantiate(wasm, imports).then(({ instance }) => done(instance));
      return {};
    },
  });
const source = readFileSync(new URL('../cad/rhizome.scad', import.meta.url), 'utf8');
for (const { id } of plan.parts) {
  const { bytes } = await renderPart(create, source, config, id);
  writeFileSync(join(out, `${id}.stl`), bytes);
}
console.log(JSON.stringify(plan.parts.map(({ id, size }) => ({ id, size, args: scadArgs(config, id) }))));
