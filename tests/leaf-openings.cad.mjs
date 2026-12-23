import assert from 'node:assert/strict';
import test from 'node:test';
import { lattice, plantOpening } from '../site/beta/openings.js';
import { DEFAULT, PRESETS, referencePlan } from '../site/model.js';
import { evaluate } from './cad-engine.mjs';

const SHAPES = [1, 2, 3, 4, 5, 6, 7, 8];
const poles = {
  standard: DEFAULT,
  smallest: PRESETS.test,
  compact: PRESETS.compact,
  widest: { ...DEFAULT, pole_d: 120, pot_bottom_d: 300, section_length: 100, bed_x: 400, bed_y: 400 },
};
const outlines = async (design) => {
  const echo = await evaluate(
    design,
    'lid',
    'for(j=[0:rows-1],c=[0:cols-1]) echo(opening=[for(k=[0:perim-1]) let(q=leaf_q(j,c,k)) [q[0]*R*PI/180,q[1]]],row=j);',
  );
  return [...echo.matchAll(/opening = (\[.*\]), row = (\d+)/g)].map(([, points, row]) => ({
    points: JSON.parse(points),
    row: Number(row),
  }));
};
const edges = (points) => points.map((point, i) => [point, points[(i + 1) % points.length]]);
const area = (points) => edges(points).reduce((sum, [[ax, az], [bx, bz]]) => sum + (ax * bz - bx * az) / 2, 0);
const thinnest = (openings, pole_d) => {
  const open = new Map();
  for (const { points, row } of openings) {
    const xs = points.map(([x]) => x);
    open.set(row, (open.get(row) ?? 0) + Math.max(...xs) - Math.min(...xs));
  }
  return 1 - Math.max(...open.values()) / (Math.PI * pole_d);
};
const total = (openings) => openings.reduce((sum, { points }) => sum + area(points), 0);

for (const [name, pole] of Object.entries(poles)) {
  const classic = outlines({ ...pole, leaf_shape: 0 });
  for (const leaf_shape of SHAPES)
    test(`${name} pole, leaf ${leaf_shape}: openings print without supports, stay apart and let roots in`, async () => {
      const design = { ...pole, leaf_shape };
      assert.deepEqual(referencePlan(design).errors, []);
      const openings = await outlines(design);
      assert(openings.length >= (await classic).length);
      for (const { points } of openings)
        for (const [[ax, az], [bx, bz]] of edges(points))
          if (bx < ax - 0.001)
            assert((Math.abs(bz - az) / (ax - bx)).toFixed(2) >= 1, `ceiling flatter than 45 degrees at ${ax}`);
      const xs = openings.map(({ points }) => points.map(([x]) => x)),
        round = Math.PI * pole.pole_d;
      for (const [i, { row }] of openings.entries()) {
        const next = openings[i + 1]?.row === row ? Math.min(...xs[i + 1]) : null;
        if (next !== null) assert(next - Math.max(...xs[i]) >= 5.5, `web of ${next - Math.max(...xs[i])} mm`);
        assert(Math.max(...xs[i]) - Math.min(...xs[i]) < round / 4);
      }
      const share = total(openings) / total(await classic);
      assert(share > 0.75, `opening area is ${share.toFixed(2)} of the classic leaf`);
      const solid = thinnest(openings, pole.pole_d),
        enough = thinnest(await outlines(DEFAULT), DEFAULT.pole_d);
      assert(
        solid >= enough - 0.01,
        `${solid.toFixed(2)} solid at the thinnest level, the classic pole has ${enough.toFixed(2)}`,
      );
    });
}
for (const [name, pole] of Object.entries(poles))
  for (const leaf_shape of SHAPES)
    test(`${name} pole, leaf ${leaf_shape}: the surface around the openings has no folds`, async () => {
      const echo = await evaluate(
        { ...pole, leaf_shape, closed_back_deg: 90 },
        'lid',
        'flat=[for(q=shell_coords()) [q[0]*R*PI/180,q[1]]]; for(j=[0:rows-1],c=[1:cols-2],k=[0:perim-1]) for(f=strip_faces(j,c,k)) echo(turn=cross(flat[f[1]]-flat[f[0]],flat[f[2]]-flat[f[0]]));',
      );
      const turns = [...echo.matchAll(/turn = (\S+)/g)].map(([, turn]) => Number(turn));
      assert(turns.length > 300);
      assert(Math.min(...turns) > 1e-5, `${turns.filter((turn) => turn <= 1e-5).length} folded triangles`);
    });
test('every plant gives another opening, and the mix changes with the pattern', async () => {
  const drawn = await Promise.all(
    SHAPES.map(async (leaf_shape) => JSON.stringify(await outlines({ ...DEFAULT, leaf_shape }))),
  );
  assert.equal(new Set(drawn).size, SHAPES.length);
  const mix = async (organic_seed) => JSON.stringify(await outlines({ ...DEFAULT, leaf_shape: 8, organic_seed }));
  assert.notEqual(await mix(1), await mix(2));
});

test('the live sketch draws the same openings as the CAD file', async () => {
  for (const pole of Object.values(poles))
    for (const leaf_shape of SHAPES) {
      const design = { ...pole, leaf_shape, closed_back_deg: 90 },
        { columns, rows } = lattice(design);
      const echo = await evaluate(
        design,
        'lid',
        'for(j=[0:rows-1],c=[0:cols-1]) echo(closed=closed_cell(c),opening=[for(k=[0:perim-1]) let(q=leaf_q(j,c,k)) [(q[0]-twist(q[1]))*cols/360+0.5,q[1]]]);',
      );
      const drawn = [...echo.matchAll(/closed = (\w+), opening = (\[.*\])/g)];
      assert.equal(drawn.length, rows * columns);
      for (const [i, [, closed, points]] of drawn.entries()) {
        const { leaf } = plantOpening(design, Math.floor(i / columns), i % columns, closed === 'true', 12, 48);
        for (const [k, [x, z]] of JSON.parse(points).entries())
          assert(Math.hypot(x - leaf[k][0], z - leaf[k][1]) < 0.001, `leaf ${leaf_shape}, opening ${i}, point ${k}`);
      }
    }
});
