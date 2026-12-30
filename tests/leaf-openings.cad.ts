import assert from 'node:assert/strict';
import test from 'node:test';
import { wall } from '../site/beta/openings.ts';
import { type Config, DEFAULT, PRESETS, referencePlan } from '../site/model.ts';
import { isList, sure } from '../site/typed.ts';
import { evaluate } from './cad-engine.ts';

const SHAPES = [1, 2, 3, 4, 5, 6, 7, 8];
const poles = {
  standard: DEFAULT,
  smallest: PRESETS.test,
  compact: PRESETS.compact,
  widest: { ...DEFAULT, pole_d: 120, pot_bottom_d: 300, section_length: 100, bed_x: 400, bed_y: 400 },
};
type Point = [x: number, z: number];
const isPoint = (point: unknown): point is Point =>
  isList(point) && point.length === 2 && point.every((part) => typeof part === 'number');
const pointsOf = (text: string) => {
  const points = JSON.parse(text);
  assert(isList(points) && points.every(isPoint));
  return points;
};
const outlines = async (design: Config) => {
  const echo = await evaluate(
    design,
    'lid',
    'for(j=[0:rows-1],c=[0:cols-1]) echo(opening=[for(k=[0:perim-1]) let(q=leaf_q(j,c,k)) [q[0]*R*PI/180,q[1]]],row=j);',
  );
  return [...echo.matchAll(/opening = (\[.*\]), row = (\d+)/g)].map(([, points, row]) => ({
    points: pointsOf(sure(points)),
    row: Number(row),
  }));
};
type Openings = Awaited<ReturnType<typeof outlines>>;
const edges = (points: Point[]) =>
  points.map((point, i): [Point, Point] => [point, sure(points[(i + 1) % points.length])]);
const area = (points: Point[]) => edges(points).reduce((sum, [[ax, az], [bx, bz]]) => sum + (ax * bz - bx * az) / 2, 0);
const thinnest = (openings: Openings, pole_d: number) => {
  const open = new Map<number, number>();
  for (const { points, row } of openings) {
    const xs = points.map(([x]) => x);
    open.set(row, (open.get(row) ?? 0) + Math.max(...xs) - Math.min(...xs));
  }
  return 1 - Math.max(...open.values()) / (Math.PI * pole_d);
};
const total = (openings: Openings) => openings.reduce((sum, { points }) => sum + area(points), 0);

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
            assert(Number((Math.abs(bz - az) / (ax - bx)).toFixed(2)) >= 1, `ceiling flatter than 45 degrees at ${ax}`);
      const xs = openings.map(({ points }) => points.map(([x]) => x)),
        round = Math.PI * pole.pole_d;
      for (const [i, { row }] of openings.entries()) {
        const own = sure(xs[i]);
        const next = openings[i + 1]?.row === row ? Math.min(...sure(xs[i + 1])) : null;
        if (next !== null) assert(next - Math.max(...own) >= 5.5, `web of ${next - Math.max(...own)} mm`);
        assert(Math.max(...own) - Math.min(...own) < round / 4);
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
  const mix = async (organic_seed: number) =>
    JSON.stringify(await outlines({ ...DEFAULT, leaf_shape: 8, organic_seed }));
  assert.notEqual(await mix(1), await mix(2));
});

const LEAF_SAMPLES = { across: 12, up: 48 };
const CLASSIC_SAMPLES = { across: 8, up: 8 };
const ROOT_SAMPLES = { across: 12, up: 10 };
const ROOTS = { wall_pattern: 1 };
const drawnBy = async (design: Config) => {
  const echo = await evaluate(
    design,
    'lid',
    'for(j=[0:rows-1],c=[0:cols-1]) echo(closed=closed_cell(j,c),opening=[for(k=[0:perim-1]) let(q=leaf_q(j,c,k)) [q[0]-twist(q[1]),q[1]]]);',
  );
  return [...echo.matchAll(/closed = (\w+), opening = (\[.*\])/g)].map(([, closed, points]) => ({
    closed: closed === 'true',
    points: pointsOf(sure(points)),
  }));
};
for (const closed_back_deg of [0, 18, 90, 234, 324, 360])
  test(`the live sketch draws the same openings as the CAD file with ${closed_back_deg} degrees closed`, async () => {
    for (const [name, pole] of Object.entries(poles))
      for (const cut of [...[0, ...SHAPES].map((leaf_shape) => ({ leaf_shape })), ROOTS]) {
        const design = { ...pole, ...cut, closed_back_deg },
          samples = design.wall_pattern ? ROOT_SAMPLES : design.leaf_shape ? LEAF_SAMPLES : CLASSIC_SAMPLES,
          drawn = await drawnBy(design),
          sketched = wall(design, samples);
        assert.equal(drawn.length, sketched.length);
        for (const [i, { closed, points }] of drawn.entries()) {
          const { hole, centre } = sure(sketched[i]);
          assert.equal(Boolean(centre), closed);
          for (const [k, [x, z]] of points.entries()) {
            const [holeX, holeZ] = sure(hole[k]);
            assert(
              Math.hypot(x - holeX, z - holeZ) < 0.001,
              `${name} ${JSON.stringify(cut)}, opening ${i}, point ${k}`,
            );
          }
        }
      }
  });
for (const [name, pole] of Object.entries(poles))
  for (const closed_back_deg of [0, 120, 300])
    test(`${name} pole, wild roots, ${closed_back_deg} degrees closed: the surface has no folds`, async () => {
      for (const organic_seed of [17, 291]) {
        const echo = await evaluate(
          { ...pole, ...ROOTS, closed_back_deg, organic_seed },
          'lid',
          'flat=[for(q=shell_coords()) [(q[0]-twist(q[1]))*R*PI/180,q[1]]]; for(j=[0:rows-1],c=[0:cols-2],k=[0:perim-1]) for(f=strip_faces(j,c,k)) if(max([for(i=f) flat[i][0]])-min([for(i=f) flat[i][0]])<PI*R) echo(turn=cross(flat[f[1]]-flat[f[0]],flat[f[2]]-flat[f[0]]));',
        );
        const turns = [...echo.matchAll(/turn = (\S+)/g)].map(([, turn]) => Number(turn));
        assert(turns.length > 300);
        assert(Math.min(...turns) > 1e-5, `${turns.filter((turn) => turn <= 1e-5).length} folded triangles`);
      }
    });
