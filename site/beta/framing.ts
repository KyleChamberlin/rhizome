// SPDX-License-Identifier: MIT
import type { Margins } from './stage.ts';

export interface Point {
  x: number;
  y: number;
  z: number;
}
export interface Room {
  width: number;
  height: number;
  margins: Margins;
}

export const FIELD_OF_VIEW = 32;
const HALF = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
const AIR = 1.05;

export const openView = ({ width, height, margins: { left, right, top, bottom } }: Room) => ({
  across: HALF * (width / height) * Math.max(0.3, (width - left - right) / width),
  up: HALF * Math.max(0.3, (height - top - bottom) / height),
});

export function distanceFor(
  corners: Point[],
  target: Point,
  { turn, tilt }: { turn: number; tilt: number },
  { across, up }: ReturnType<typeof openView>,
) {
  const distances = corners.map((corner) => {
    const x = corner.x - target.x,
      y = corner.y - target.y,
      z = corner.z - target.z,
      towards = x * Math.sin(turn) + z * Math.cos(turn),
      sideways = x * Math.cos(turn) - z * Math.sin(turn),
      near = towards * Math.cos(tilt) + y * Math.sin(tilt),
      above = y * Math.cos(tilt) - towards * Math.sin(tilt);
    return near + AIR * Math.max(Math.abs(sideways) / across, Math.abs(above) / up);
  });
  return Math.max(0, ...distances);
}

export const printerCorners = ({ x, y, z }: Point) =>
  [-1, 1].flatMap((side) => [
    { x: side * (x / 2 + 3), y: -1.5, z: y / 2 + 0.7 },
    { x: side * (x / 2 + 3), y: z + 6.5, z: 1.2 },
  ]);
