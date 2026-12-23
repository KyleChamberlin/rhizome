import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import createOpenSCAD from '@lofcz/openscad-wasm';
import type { CreateEngine } from '../site/cad-job.ts';
import { PARTS, scadArgs } from '../site/model.ts';
import { sure } from '../site/typed.ts';

const wasm = new WebAssembly.Module(
  readFileSync(new URL('openscad.wasm', import.meta.resolve('@lofcz/openscad-wasm'))),
);
export const source = readFileSync(new URL('../cad/rhizome.scad', import.meta.url), 'utf8');

export const createEngine: CreateEngine = (options) =>
  createOpenSCAD({
    ...options,
    instantiateWasm(imports: WebAssembly.Imports, done: (instance: WebAssembly.Instance) => void) {
      WebAssembly.instantiate(wasm, imports).then(done);
      return {};
    },
  });

const withoutShapes = PARTS.map((id) => `module ${id}() {}`).join('\n');

export async function evaluate(config: unknown, part: string, query = '') {
  const engine = await createEngine({ noInitialRun: true, print() {}, printErr() {} });
  engine.FS.writeFile('/input.scad', [source, withoutShapes, query].join('\n'));
  engine.callMain(['/input.scad', '-o', '/out.echo', ...scadArgs(config, part)]);
  return new TextDecoder().decode(engine.FS.readFile('/out.echo', { encoding: 'binary' }));
}

const SLOT_MM = 1000;
type Point = [x: number, y: number, z: number];
export async function overlaps(config: unknown, poses: string[], overrides = '') {
  const engine = await createEngine({ noInitialRun: true, print() {}, printErr() {} });
  const probes = poses.map(
    (pose, i) => `translate([${(i + 1) * SLOT_MM},0,0]) { translate([0,0,5000]) cube(1); intersection() { ${pose} } }`,
  );
  engine.FS.writeFile('/input.scad', [source, 'module lid() {}', overrides, ...probes].join('\n'));
  const args = ['/input.scad', '--backend', 'Manifold', '--export-format', 'binstl', '-o', '/out.stl'];
  engine.callMain([...args, ...scadArgs(config, 'lid')]);
  const view = new DataView(engine.FS.readFile('/out.stl', { encoding: 'binary' }).buffer);
  const volumes = poses.map(() => -1);
  for (let at = 84; at < view.byteLength; at += 50) {
    const vertex = (corner: number): Point => {
      const axis = (offset: number) => view.getFloat32(at + corner + offset, true);
      return [axis(0), axis(4), axis(8)];
    };
    const a = vertex(12),
      b = vertex(24),
      c = vertex(36);
    const slot = Math.round(a[0] / SLOT_MM);
    for (const p of [a, b, c]) p[0] -= slot * SLOT_MM;
    const [x, y, z] = a;
    volumes[slot - 1] =
      sure(volumes[slot - 1]) +
      (x * (b[1] * c[2] - b[2] * c[1]) - y * (b[0] * c[2] - b[2] * c[0]) + z * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return volumes.map((volume) => Math.max(0, Number(volume.toFixed(3))));
}

export const clear = (volumes: number[], message?: string) =>
  assert.deepEqual(
    volumes,
    volumes.map(() => 0),
    message ?? 'the parts overlap',
  );
export const blocked = (volumes: number[], message: string) =>
  assert(Math.min(...volumes) > 0, `${message}: ${volumes}`);
