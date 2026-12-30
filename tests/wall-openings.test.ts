import assert from 'node:assert/strict';
import test from 'node:test';
import { lattice, openShare, type Spot, wall } from '../site/beta/openings.ts';
import { type Config, DEFAULT, PRESETS, referencePlan } from '../site/model.ts';
import { sure } from '../site/typed.ts';

const SAMPLES = { across: 12, up: 10 };
const ROOTS = { ...DEFAULT, wall_pattern: 1 };
const poles = {
  standard: {},
  smallest: PRESETS.test,
  small: PRESETS.small,
  compact: PRESETS.compact,
  tall: { pole_d: 120, pot_bottom_d: 300, section_length: 400 },
};
const millimetres = ({ pole_d }: Config) => (Math.PI * pole_d) / 360;
const openings = (design: Config) =>
  wall(design, SAMPLES)
    .filter(({ centre }) => !centre)
    .map(({ hole }) => hole.map(([x, z]): Spot => [x * millimetres(design), z]));
const edges = (hole: Spot[]) => hole.map((spot, i): [Spot, Spot] => [spot, sure(hole[(i + 1) % hole.length])]);
const reach = ([px, pz]: Spot, [ax, az]: Spot, [bx, bz]: Spot) => {
  const x = bx - ax,
    z = bz - az,
    t = Math.min(1, Math.max(0, ((px - ax) * x + (pz - az) * z) / (x * x + z * z || 1)));
  return Math.hypot(px - ax - t * x, pz - az - t * z);
};
const designs = (sizes: Partial<Config>) =>
  [10, 22, 35].flatMap((gap_width) =>
    [3, 4.5, 8].flatMap((branch_width) =>
      [0, 18, 120, 300].flatMap((closed_back_deg) =>
        [17, 154, 291].map((organic_seed) => ({
          ...ROOTS,
          ...sizes,
          wall_pattern: 1,
          gap_width,
          branch_width,
          closed_back_deg,
          organic_seed,
        })),
      ),
    ),
  );

for (const [name, sizes] of Object.entries(poles)) {
  test(`${name} pole: every branch of the wild roots climbs steeper than 45 degrees`, () => {
    for (const design of designs(sizes))
      for (const hole of openings(design))
        for (const [[ax, az], [bx, bz]] of edges(hole))
          if (bx < ax - 0.001)
            assert(Math.abs(bz - az) / (ax - bx) >= 1, `at ${ax}, ${az} in ${JSON.stringify(design)}`);
  });
  test(`${name} pole: no branch is much thinner than asked`, () => {
    for (const design of designs(sizes).filter(({ organic_seed }) => organic_seed === 17)) {
      const all = openings(design),
        { branch } = lattice(design);
      for (const [i, hole] of all.entries())
        for (const other of all.slice(i + 1)) {
          const [[x, z], [ox, oz]] = [sure(hole[0]), sure(other[0])];
          if (Math.abs(x - ox) > 60 || Math.abs(z - oz) > 90) continue;
          const thin = Math.min(...hole.flatMap((spot) => edges(other).map(([a, b]) => reach(spot, a, b))));
          assert(thin >= 0.65 * branch, `${thin.toFixed(1)} mm for ${branch} mm in ${JSON.stringify(design)}`);
        }
    }
  });
}
test('wild roots leave about twice as much open as any leaf', () => {
  const leaves = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((leaf_shape) => openShare({ ...DEFAULT, leaf_shape }));
  assert(openShare(ROOTS) > 1.8 * Math.max(...leaves));
});
test('more empty space opens the wall, and more support closes it', () => {
  const space = [10, 14, 18, 22, 28, 35].map((gap_width) => openShare({ ...ROOTS, gap_width })),
    support = [3, 4.5, 6, 8].map((branch_width) => openShare({ ...ROOTS, branch_width }));
  assert.deepEqual(
    space,
    space.toSorted((a, b) => a - b),
  );
  assert.deepEqual(
    support,
    support.toSorted((a, b) => b - a),
  );
});
test('every shuffle grows other roots, and the same number always the same', () => {
  const drawn = [17, 154, 291, 428].map((organic_seed) => JSON.stringify(openings({ ...ROOTS, organic_seed })));
  assert.equal(new Set(drawn).size, 4);
  assert.equal(JSON.stringify(openings(ROOTS)), drawn[0]);
});
for (const wall_pattern of [0, 1])
  test(`pattern ${wall_pattern}: what is closed stays closed, and the rest stays open up to 90%`, () => {
    for (const leaf_shape of [0, 1, 6])
      for (let percent = 1; percent <= 100; percent++) {
        const closed_back_deg = percent * 3.6,
          design = { ...DEFAULT, wall_pattern, leaf_shape, closed_back_deg },
          open = openings(design);
        for (const hole of open)
          for (const [x] of hole) {
            const away = Math.abs(((((x / millimetres(design) + 180) % 360) + 360) % 360) - 180);
            assert(away >= closed_back_deg / 2 - 0.001, `an opening at ${away} degrees with ${percent}% closed`);
          }
        if (percent <= 90) assert(open.length, `nothing open with ${percent}% closed`);
        if (percent === 100) assert.equal(open.length, 0);
      }
  });
test('a nearly closed pole gets a warning and can still be made', () => {
  const about = (closed_back_deg: number) => {
    const { errors, warnings } = referencePlan({ ...DEFAULT, closed_back_deg });
    assert.deepEqual(errors, []);
    return warnings.some((text) => /10% of the circumference/.test(text));
  };
  assert.deepEqual([0, 180, 324, 327.6, 360].map(about), [false, false, false, true, true]);
});
