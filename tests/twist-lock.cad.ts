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
const FITS: [pole_d: number, gap: number][] = [
  ...FAMILIES.map((pole_d): [number, number] => [pole_d, 0.35]),
  [30, LOOSEST],
  [120, LOOSEST],
];

for (const [pole_d, lock_radial_gap] of FITS) {
  const pole = poleOf(pole_d, { lock_radial_gap });
  const slack = (lock_radial_gap / (pole_d / 2 - 5.2)) * (180 / Math.PI);
  const title = `${pole_d} mm pole, ${lock_radial_gap} mm gap`;

  test(`${title}: goes in and turns freely, apart from the click`, async () => {
    const inward = steps(20, 0, 8).map((lift) => joint(lift, TURN)),
      around = steps(TURN, 0, 10).map((turn) => joint(0, turn));
    clear(await overlaps(pole, [...inward, ...around], 'detent_click=-0.05;'));
    const [entry, click, locked] = await overlaps(pole, [joint(0, TURN), joint(0, TURN / 2), joint(0, 0)]);
    clear([sure(entry), sure(locked)], 'nothing is strained before or after the turn');
    assert(sure(click) > 0 && sure(click) < 2, `the tongue bends a little: ${click}`);
  });

  test(`${title}: cannot be pulled off or turned past the stop once locked`, async () => {
    blocked(await overlaps(pole, [joint(pole.lock_axial_gap + 0.2, 0), joint(0, -slack - 2)]), 'held');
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
