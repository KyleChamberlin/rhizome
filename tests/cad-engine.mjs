import { readFileSync } from 'node:fs';
import createOpenSCAD from '@lofcz/openscad-wasm';
import { PARTS, scadArgs } from '../site/model.js';

const wasm = new WebAssembly.Module(
  readFileSync(new URL('openscad.wasm', import.meta.resolve('@lofcz/openscad-wasm'))),
);
export const source = readFileSync(new URL('../cad/rhizome.scad', import.meta.url), 'utf8');

export const createEngine = (options) =>
  createOpenSCAD({
    ...options,
    instantiateWasm(imports, done) {
      WebAssembly.instantiate(wasm, imports).then(done);
      return {};
    },
  });

const withoutShapes = PARTS.map((id) => `module ${id}() {}`).join('\n');

export async function evaluate(config, part, query = '') {
  const engine = await createEngine({ noInitialRun: true, print() {}, printErr() {} });
  engine.FS.writeFile('/input.scad', [source, withoutShapes, query].join('\n'));
  engine.callMain(['/input.scad', '-o', '/out.echo', ...scadArgs(config, part)]);
  return new TextDecoder().decode(engine.FS.readFile('/out.echo'));
}
