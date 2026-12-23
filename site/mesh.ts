// SPDX-License-Identifier: MIT
import type { Size } from './model.ts';
import type { Bytes } from './stl.ts';

export interface Mesh {
  points: Size[];
  triangles: Uint32Array;
  low: Size;
  high: Size;
}

const each = (a: Size, b: Size, pick: (x: number, y: number) => number): Size => [
  pick(a[0], b[0]),
  pick(a[1], b[1]),
  pick(a[2], b[2]),
];

export function readMesh(stl: Bytes): Mesh {
  const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength),
    count = view.getUint32(80, true),
    places = new Map<string, number>(),
    points: Size[] = [],
    triangles = new Uint32Array(count * 3);
  let low: Size = [Infinity, Infinity, Infinity],
    high: Size = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * 3; i++) {
    const at = 84 + 50 * Math.floor(i / 3) + 12 + 12 * (i % 3),
      point: Size = [view.getFloat32(at, true), view.getFloat32(at + 4, true), view.getFloat32(at + 8, true)],
      key = point.join();
    let index = places.get(key);
    if (index === undefined) {
      index = points.length;
      places.set(key, index);
      points.push(point);
      low = each(low, point, Math.min);
      high = each(high, point, Math.max);
    }
    triangles[i] = index;
  }
  return { points, triangles, low, high };
}
