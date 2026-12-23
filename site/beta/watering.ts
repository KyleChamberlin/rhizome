// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import type { Config } from '../model.ts';
import { type Outline, TANK_FLOOR, turned } from './sketch.ts';

const FLOOR = TANK_FLOOR + 0.2;
const RIM = 18;
const CONE = 0.92;
const CHIMNEY = 5.1;

export function poolOutline({ pole_d, reservoir_height }: Config, share: number): Outline {
  const wall = pole_d / 2 - 3.7,
    cone = pole_d / 2 - 8.4,
    foot = FLOOR + (cone - CHIMNEY) / CONE,
    top = FLOOR + Math.max(0.01, share) * (RIM + reservoir_height - 12 - FLOOR),
    inner = Math.max(CHIMNEY, cone - (top - FLOOR) * CONE);
  return [
    [cone, FLOOR],
    [wall, FLOOR],
    [wall, FLOOR],
    [wall, top],
    [wall, top],
    [inner, top],
    [inner, top],
    ...((top > foot ? [[CHIMNEY, foot]] : []) satisfies Outline),
    [cone, FLOOR],
  ];
}
export const pool = (config: Config, share: number) => turned(poolOutline(config, share));

const TAILS = {
  hanging: [
    [1.5, -24],
    [0, -8],
  ],
  resting: [
    [10, 16.8],
    [5, 17.2],
    [0.6, 20],
  ],
} satisfies Record<string, [y: number, z: number][]>;
export const WICK_STEPS = 90;
export const WICK_SIDES = 8;
export const WICK_TOP = 0.5;
export function cord({ pole_d, reservoir_height }: Config, tail: keyof typeof TAILS) {
  const r = pole_d / 2,
    top = RIM + reservoir_height - 10,
    foot = FLOOR + (r - 13.5) / CONE,
    half = (points: [y: number, z: number][]) =>
      new THREE.CatmullRomCurve3(
        points.map(([y, z]) => new THREE.Vector3(0, y, z)),
        false,
        'centripetal',
      );
  const down = half([...TAILS[tail], [0, (foot + top) / 2], [0.2, top - 4], [4, top + 2.2]]),
    up = half([
      [4, top + 2.2],
      [7.2, top - 3],
      [7, foot + 4],
      [r - 8, FLOOR + 4.5],
      [r - 5.8, FLOOR + 1.6],
    ]);
  const whole = new (class extends THREE.Curve<THREE.Vector3> {
    override getPoint(t: number, target = new THREE.Vector3()) {
      return t < WICK_TOP ? down.getPoint(t / WICK_TOP, target) : up.getPoint((t - WICK_TOP) / (1 - WICK_TOP), target);
    }
  })();
  return new THREE.TubeGeometry(whole, WICK_STEPS, 1.8, WICK_SIDES);
}
