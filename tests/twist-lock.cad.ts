import assert from 'node:assert/strict';
import test from 'node:test';
import { type Config, DEFAULT } from '../site/model.ts';
import { sure } from '../site/typed.ts';
import { blocked, clear, overlaps } from './cad-engine.ts';

const TURN = 35;
const steps = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
const joint = (lift: number, turn: number, shift = [0, 0]) =>
  `test_male(); translate([${shift},${3 + lift}]) rotate([0,0,${turn}]) test_female();`;
const aside = (by: number) =>
  steps(0, 330, 11).map((turn) => [by * Math.cos((turn * Math.PI) / 180), by * Math.sin((turn * Math.PI) / 180)]);
const poleOf = (pole_d: number, change: Partial<Config> = {}) => ({
  ...DEFAULT,
  pole_d,
  pot_bottom_d: pole_d + 60,
  reservoir_height: 120,
  reinforcement: false,
  ...change,
});
const FAMILIES = [30, 40, 45, 50, 65, 80, 120];
const LOOSEST = 0.8;
const JUST_CLEAR = -0.02;
const WITHOUT_BUMPS = 'detent_click=-0.1;';
const FITS: [pole_d: number, gap: number][] = [
  ...FAMILIES.map((pole_d): [number, number] => [pole_d, 0.35]),
  [30, LOOSEST],
  [120, LOOSEST],
];

for (const [pole_d, lock_radial_gap] of FITS) {
  const pole = poleOf(pole_d, { lock_radial_gap }),
    touching = { ...pole, lock_squeeze: JUST_CLEAR };
  const slack = (lock_radial_gap / (pole_d / 2 - 5.2)) * (180 / Math.PI);
  const title = `${pole_d} mm pole, ${lock_radial_gap} mm gap`;

  test(`${title}: goes in and turns freely, then tightens little by little`, async () => {
    const inward = steps(20, 0, 8).map((lift) => joint(lift, TURN)),
      around = steps(TURN, 7, 8).map((turn) => joint(0, turn));
    clear(await overlaps(pole, [...inward, ...around], WITHOUT_BUMPS));
    const [early, late, locked] = await overlaps(pole, [joint(0, 4), joint(0, 2), joint(0, 0)], WITHOUT_BUMPS);
    assert(sure(early) < sure(late) && sure(late) < sure(locked), `tighter to the end: ${[early, late, locked]}`);
  });

  test(`${title}: clicks, also when the parts are pushed aside`, async () => {
    const [entry, click, locked] = await overlaps(touching, [joint(0, TURN), joint(0, TURN / 2), joint(0, 0)]);
    clear([sure(entry), sure(locked)], 'the springs rest before and after the turn');
    const pushed = await overlaps(
      touching,
      aside(0.99 * lock_radial_gap).map((shift) => joint(0, TURN / 2, shift)),
    );
    assert(Math.min(...pushed) > sure(click) / 2 && sure(click) > 1, `${click} centred, ${pushed} pushed aside`);
  });

  test(`${title}: the springs stay bent until just before the end, then drop`, async () => {
    const drop = Math.max(2.05, (0.634 / (pole_d / 2 - 5.2 + lock_radial_gap)) * (180 / Math.PI));
    const front = 'translate([-R-5,-4.5,14]) cube([R,9,6]);';
    const bentBy = (bend: number, turn: number) => `${joint(0, turn, [-bend, 0])} ${front}`;
    const [bent, dropping, rested] = await overlaps(touching, [
      bentBy(0.45, drop + 0.4),
      bentBy(0.35, drop - 1),
      bentBy(0.02, 0),
    ]);
    blocked([sure(bent)], 'still bent');
    clear([sure(dropping), sure(rested)], 'the springs have dropped');
  });

  test(`${title}: has no play once it has clicked`, async () => {
    blocked(
      await overlaps(
        touching,
        aside(0.1).map((shift) => joint(0, 0, shift)),
      ),
      'sideways',
    );
    blocked(await overlaps(touching, [joint(0.1, 0), joint(0, 3)]), 'up and back');
  });

  test(`${title}: cannot be pulled off or turned past the stop once locked`, async () => {
    blocked(await overlaps(touching, [joint(0.2, 0), joint(0, -slack - 2)]), 'held');
  });
}

for (const pole_d of [30, 65])
  test(`${pole_d} mm pole: goes in one way round only, even with the loosest gap and off centre`, async () => {
    const wrong = [
      ...steps(TURN + 20, TURN + 340, 8),
      ...steps(TURN + 114, TURN + 126, 2),
      ...steps(TURN + 234, TURN + 246, 2),
    ];
    const push = 0.99 * LOOSEST;
    const pushed = (turn: number) => [push * Math.cos((turn * Math.PI) / 180), push * Math.sin((turn * Math.PI) / 180)];
    const poses = wrong.flatMap((turn) => [joint(12, turn), joint(12, turn, pushed(turn))]);
    blocked(await overlaps(poleOf(pole_d, { lock_radial_gap: LOOSEST }), poses), 'refused');
  });

test('parts that stand on the bed on their outer edge have it bevelled', async () => {
  const edge = '$fn=144; difference() { cylinder(h=0.2,r=R+1); translate([0,0,-1]) cylinder(h=2,r=R-0.3); }';
  clear(
    await overlaps(
      poleOf(45),
      ['base', 'section', 'test_male', 'test_female'].map((part) => `${part}(); ${edge}`),
    ),
  );
});
