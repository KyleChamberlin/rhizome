import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { type CreateEngine, renderPart } from '../site/cad-job.ts';
import {
  type Config,
  cadKey,
  DEFAULT,
  designFile,
  isSameStack,
  normalize,
  PARTS,
  PRESETS,
  presetFile,
  readDesign,
  referencePlan,
  scadArgs,
  stockMatch,
} from '../site/model.ts';
import { checkBinaryStl, dropCollapsedTriangles, isClosed, matchesPlan } from '../site/stl.ts';
import { sure } from '../site/typed.ts';
import type { InitOptions } from '../site/vendor/openscad/openscad.js';

const root = new URL('../', import.meta.url);
const get = async (path: string) => new Uint8Array(await readFile(new URL(path, root)));
const fixtures = JSON.parse(await readFile(new URL('./planner-fixtures.json', import.meta.url), 'utf8')) as {
  input: unknown;
  expected: unknown;
}[];
for (const [i, f] of fixtures.entries())
  test(`planner fixture ${i + 1}`, () => assert.deepEqual(referencePlan(f.input), f.expected));
test('only sizes too small for a plant are called test prints', () => {
  const calledTest = (design: Partial<Config>) =>
    referencePlan({ ...DEFAULT, reinforcement: false, ...design }).warnings.filter((w) =>
      /test prints|for roots/.test(w),
    ).length;
  assert.equal(calledTest({ pole_d: 40, section_length: 51.4 }), 0);
  assert.equal(calledTest({ pole_d: 39 }), 1);
  assert.equal(calledTest({ section_length: 51 }), 1);
  assert.equal(calledTest({ pole_d: 30, section_length: 40 }), 2);
});
const LOWEST_TANK = 40;
test('the smallest sizes the plan names are accepted, and a tenth less is not', () => {
  const roomy = { ...DEFAULT, pot_bottom_d: 300, bed_x: 500, bed_y: 500, bed_z: 500 };
  for (let pole_d = 30; pole_d <= 120; pole_d++)
    for (const rod_d of [0, 8, 10.5, 12.7, 20].filter((rod) => rod < pole_d - 29.1)) {
      const design = { ...roomy, pole_d, ...(rod_d ? { rod_d } : { reinforcement: false }) };
      const { min_soil_h, min_section_h, min_reservoir_h } = referencePlan(design).dimensions;
      const smallest = { soil_height: min_soil_h, section_length: min_section_h, reservoir_height: min_reservoir_h };
      assert.deepEqual(referencePlan({ ...design, ...smallest }).errors, []);
      for (const [name, size] of Object.entries(smallest)) {
        if (name === 'reservoir_height' && size === LOWEST_TANK) continue;
        assert.equal(Number(size.toFixed(1)), size, `${name} is named in tenths of a millimetre`);
        const [advice, ...others] = referencePlan({ ...design, ...smallest, [name]: size - 0.1 }).errors;
        assert(advice?.includes(`at least ${size.toFixed(1)} mm`), advice);
        assert.deepEqual(others, []);
      }
    }
});
test('stock meshes only for a matching CAD key', () => {
  assert(stockMatch(DEFAULT));
  assert(stockMatch({ ...DEFAULT, section_count: 5, bed_z: 300 }));
  assert(!stockMatch({ ...DEFAULT, reservoir_height: 106 }));
  assert(!stockMatch({ ...DEFAULT, organic_seed: 18 }));
  assert.notEqual(cadKey(DEFAULT), cadKey(PRESETS.compact));
});
test('reject malformed and untrusted CAD arguments', () => {
  assert.throws(() => normalize({ pole_d: '65;cube(10)' }));
  assert.throws(() => normalize({ soil_height: NaN }));
  assert.throws(() => normalize({ reinforcement: 'false' }));
  assert.throws(() => scadArgs(DEFAULT, 'assembly'));
  const args = scadArgs({ ...DEFAULT, section_count: 9, bed_z: 300 }, 'section');
  assert(args.includes('part="section"'));
  assert(args.includes('section_length=180'));
  assert(!args.some((x) => /section_count|bed_z/.test(x)));
});
test('a design from before the leaf shapes keeps the opening it was printed with', () => {
  const { leaf_shape, ...earlier } = PRESETS.compact;
  assert.equal(leaf_shape, 0);
  assert.deepEqual(readDesign({ schema_version: 1, cad_version: '0.2.0', config: earlier }), PRESETS.compact);
  assert.deepEqual(readDesign({ schema_version: 1, cad_version: '0.3.0', config: DEFAULT }), DEFAULT);
});
test('a design from before the tightening lock gets the new lock, not its old play', () => {
  const { lock_squeeze, ...measured } = PRESETS.compact;
  const earlier = { ...measured, lock_axial_gap: 0.25 };
  assert.deepEqual(readDesign({ schema_version: 1, cad_version: '0.7.0', config: earlier }), PRESETS.compact);
  const tighter = { ...PRESETS.compact, lock_squeeze: 0.05 };
  assert.deepEqual(readDesign({ schema_version: 1, cad_version: '0.8.0', config: tighter }), tighter);
  assert.equal(lock_squeeze, 0.1);
});
test('a design from before the wild roots keeps its leaves, and its pole can still grow', () => {
  const { wall_pattern, gap_width, branch_width, ...earlier } = PRESETS.large;
  const file = { schema_version: 1, cad_version: '0.9.0', config: earlier };
  assert.deepEqual(readDesign(file), PRESETS.large);
  assert.deepEqual([wall_pattern, gap_width, branch_width], [0, 22, 5]);
  assert(isSameStack(file));
  assert(!isSameStack({ ...file, cad_version: '0.8.0' }));
});
test('design and native customizer roundtrip', () => {
  assert.deepEqual(readDesign(designFile(PRESETS.compact)), PRESETS.compact);
  assert.throws(() => readDesign({ schema_version: 2, cad_version: '0.4.0', config: DEFAULT }));
  assert.throws(() => readDesign({ schema_version: 1, cad_version: '0.4.0' }));
  const set: Record<string, string> = presetFile(PRESETS.compact).parameterSets['RHIZOME web design'];
  assert.equal(set.reinforcement, 'false');
  assert.equal(set.part, 'section');
});
for (const p of referencePlan(DEFAULT).parts)
  test(`stock ${p.id} binary STL dimensions`, async () => {
    const b = await get(`site/assets/stl/${p.id}.stl`);
    const meta = checkBinaryStl(b);
    assert(meta.triangles > 0);
    assert(matchesPlan(meta.size, p.size), `${meta.size} != ${p.size}`);
  });
test('invalid STL rejected', async () => {
  const b = await get('site/assets/stl/section.stl');
  assert.throws(() => checkBinaryStl(b.subarray(0, b.length - 1)));
  assert.throws(() => checkBinaryStl(new Uint8Array(84)));
});
const corner = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  solid = [
    [0, 2, 1],
    [0, 1, 3],
    [1, 2, 3],
    [2, 0, 3],
  ];
const stl = (faces: number[][]) => {
  const b = new Uint8Array(84 + 50 * faces.length),
    v = new DataView(b.buffer);
  v.setUint32(80, faces.length, true);
  for (const [i, f] of faces.entries())
    for (const [j, c] of f.entries())
      for (const [k, x] of sure(corner[c]).entries()) v.setFloat32(96 + i * 50 + j * 12 + k * 4, x, true);
  return b;
};
const withHole = stl(solid.slice(1)),
  withFlippedFace = stl([sure(solid[0]).toReversed(), ...solid.slice(1)]);
test('collapsed triangles are dropped without disturbing the rest', () => {
  assert.deepEqual(
    dropCollapsedTriangles(stl([[0, 0, 1], ...solid.slice(0, 2), [3, 1, 3], ...solid.slice(2), [2, 2, 2]])),
    stl(solid),
  );
  const clean = stl(solid);
  assert.equal(dropCollapsedTriangles(clean), clean);
});
test('a surface is closed when neighbours share every edge in opposite directions', () => {
  assert(isClosed(stl(solid)));
  assert(!isClosed(withHole), 'a hole');
  assert(!isClosed(withFlippedFace), 'a flipped face');
  assert(!isClosed(stl([...solid, sure(solid[0])])), 'a doubled face');
});
test('zero and minus zero are the same corner', () => {
  const b = stl(solid);
  new DataView(b.buffer).setFloat32(96, -0, true);
  assert(isClosed(b));
});
for (const id of PARTS)
  test(`stock ${id} has a closed surface`, async () => assert(isClosed(await get(`site/assets/stl/${id}.stl`))));
const fakeEngine =
  (
    output: (name: string) => Uint8Array,
    run: (args: string[], options: InitOptions) => number,
    writeFile: (name: string, data: string | ArrayBufferView) => void = () => {},
  ): CreateEngine =>
  async (options) => ({ FS: { writeFile, readFile: output }, callMain: (args) => run(args, options) });
for (const [flaw, bytes] of Object.entries({ 'a hole': withHole, 'a flipped face': withFlippedFace }))
  test(`a part with ${flaw} is refused by name`, async () => {
    const engine = fakeEngine(
      () => bytes,
      () => 0,
    );
    await assert.rejects(renderPart(engine, '', DEFAULT, 'section'), /Rooting section could not be made/);
  });
test('CAD adapter uses current parameters, exact binary bytes and documented CLI', async () => {
  const b = await get('site/assets/stl/section.stl');
  let args: string[] = [],
    source: string | ArrayBufferView = '';
  const fake = fakeEngine(
    (name) => {
      assert.equal(name, '/out.stl');
      return b;
    },
    (a) => {
      args = a;
      return 0;
    },
    (name, s) => {
      assert.equal(name, '/input.scad');
      source = s;
    },
  );
  const actual = await renderPart(fake, 'cube(1);', { ...DEFAULT, section_length: 120 }, 'section');
  assert.equal(source, 'cube(1);');
  assert(args.includes('--backend'));
  assert(args.includes('Manifold'));
  assert(args.includes('section_length=120'));
  assert(args.includes('part="section"'));
  assert.deepEqual(actual.bytes, b);
});
test('CAD adapter rejects reported error even with zero return code', async () => {
  const fake = fakeEngine(
    () => {
      throw Error('must not read output');
    },
    (_, { printErr }) => {
      sure(printErr)('ERROR: assertion failed');
      return 0;
    },
  );
  await assert.rejects(renderPart(fake, 'bad', DEFAULT, 'base'), /assertion failed/);
});
test('the page links to the source of the CAD engine release it ships', async () => {
  const page = await readFile(new URL('site/index.html', root), 'utf8');
  const tools = await readFile(new URL('mise.toml', root), 'utf8');
  const [, version] = sure(
    tools.match(/\[tools\."http:openscad-wasm"\]\nversion = "([^"]+)"/),
    'The engine in mise.toml',
  );
  assert(page.includes(`href="https://github.com/openscad/openscad/releases/tag/openscad-${version}"`));
});
test('CAD asset has not diverged from original source', async () =>
  assert.deepEqual(await get('cad/rhizome.scad'), await get('site/assets/rhizome.scad')));
