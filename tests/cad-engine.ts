import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import createOpenSCAD from '@lofcz/openscad-wasm';
import { PARTS, scadArgs } from '../site/model.ts';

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

const SLOT_MM = 1000;
export async function overlaps(config, poses, overrides = '') {
  const engine = await createEngine({ noInitialRun: true, print() {}, printErr() {} });
  const probes = poses.map(
    (pose, i) => `translate([${(i + 1) * SLOT_MM},0,0]) { translate([0,0,5000]) cube(1); intersection() { ${pose} } }`,
  );
  engine.FS.writeFile('/input.scad', [source, 'module lid() {}', overrides, ...probes].join('\n'));
  const args = ['/input.scad', '--backend', 'Manifold', '--export-format', 'binstl', '-o', '/out.stl'];
  engine.callMain([...args, ...scadArgs(config, 'lid')]);
  const view = new DataView(engine.FS.readFile('/out.stl').buffer);
  const volumes = poses.map(() => -1);
  for (let at = 84; at < view.byteLength; at += 50) {
    const [a, b, c] = [12, 24, 36].map((corner) => [0, 4, 8].map((axis) => view.getFloat32(at + corner + axis, true)));
    const slot = Math.round(a[0] / SLOT_MM);
    for (const p of [a, b, c]) p[0] -= slot * SLOT_MM;
    const [x, y, z] = a;
    volumes[slot - 1] +=
      (x * (b[1] * c[2] - b[2] * c[1]) - y * (b[0] * c[2] - b[2] * c[0]) + z * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return volumes.map((volume) => Math.max(0, Number(volume.toFixed(3))));
}

export const clear = (volumes, message) =>
  assert.deepEqual(
    volumes,
    volumes.map(() => 0),
    message ?? 'the parts overlap',
  );
export const blocked = (volumes, message) => assert(Math.min(...volumes) > 0, `${message}: ${volumes}`);
