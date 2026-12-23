// SPDX-License-Identifier: MIT
import type { Size } from './model.ts';
import { sure } from './typed.ts';

export type Bytes = Uint8Array<ArrayBuffer>;
export interface StlFacts {
  triangles: number;
  size: Size;
}
export const SIZE_TOLERANCE_MM = 0.01;
export const matchesPlan = (size: Size, planned: Size) =>
  size.every((x, i) => Math.abs(x - sure(planned[i])) <= SIZE_TOLERANCE_MM);
export function checkBinaryStl(bytes: unknown): StlFacts {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 134) throw Error('Missing or empty binary STL');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    n = dv.getUint32(80, true);
  if (!n || 84 + 50 * n !== bytes.byteLength) throw Error('Invalid binary STL length');
  const axis = (offset: number) => {
    let min = Infinity,
      max = -Infinity;
    for (let i = 0; i < n; i++)
      for (let v = 0; v < 3; v++) {
        const x = dv.getFloat32(84 + i * 50 + 12 + v * 12 + offset, true);
        if (!Number.isFinite(x)) throw Error('Nonfinite STL vertex');
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
    return max - min;
  };
  return { triangles: n, size: [axis(0), axis(4), axis(8)] };
}
export function isClosed(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    faces = view.getUint32(80, true),
    corners = new Map<string, number>(),
    edges = new Set<number>(),
    stride = 3 * faces;
  const corner = (at: number) => {
    const place = `${view.getFloat32(at, true)},${view.getFloat32(at + 4, true)},${view.getFloat32(at + 8, true)}`;
    const known = corners.get(place) ?? corners.size;
    corners.set(place, known);
    return known;
  };
  for (let i = 0; i < faces; i++) {
    const at = 84 + i * 50,
      a = corner(at + 12),
      b = corner(at + 24),
      c = corner(at + 36);
    edges
      .add(a * stride + b)
      .add(b * stride + c)
      .add(c * stride + a);
  }
  if (edges.size !== 3 * faces) return false;
  for (const edge of edges) if (!edges.has((edge % stride) * stride + Math.floor(edge / stride))) return false;
  return true;
}
export function dropCollapsedTriangles(bytes: Bytes): Bytes {
  const words = (at: number) => bytes.subarray(at, at + 12).join();
  const count = new DataView(bytes.buffer, bytes.byteOffset).getUint32(80, true);
  let kept = 0;
  for (let i = 0; i < count; i++) {
    const at = 84 + i * 50,
      a = words(at + 12),
      b = words(at + 24),
      c = words(at + 36);
    if (a === b || b === c || c === a) continue;
    if (kept !== i) bytes.copyWithin(84 + kept * 50, at, at + 50);
    kept++;
  }
  if (kept === count) return bytes;
  new DataView(bytes.buffer, bytes.byteOffset).setUint32(80, kept, true);
  return bytes.slice(0, 84 + kept * 50);
}
