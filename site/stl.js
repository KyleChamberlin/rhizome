// SPDX-License-Identifier: MIT
export const SIZE_TOLERANCE_MM = 0.01;
export const matchesPlan = (size, planned) => size.every((x, i) => Math.abs(x - planned[i]) <= SIZE_TOLERANCE_MM);
export function checkBinaryStl(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 134) throw Error('Missing or empty binary STL');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    n = dv.getUint32(80, true);
  if (!n || 84 + 50 * n !== bytes.byteLength) throw Error('Invalid binary STL length');
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++)
    for (let v = 0; v < 3; v++)
      for (let j = 0; j < 3; j++) {
        const x = dv.getFloat32(84 + i * 50 + 12 + v * 12 + j * 4, true);
        if (!Number.isFinite(x)) throw Error('Nonfinite STL vertex');
        min[j] = Math.min(min[j], x);
        max[j] = Math.max(max[j], x);
      }
  return { triangles: n, size: max.map((x, j) => x - min[j]) };
}
export function isClosed(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    faces = view.getUint32(80, true),
    corners = new Map(),
    edges = new Set(),
    stride = 3 * faces;
  const corner = (at) => {
    const place = `${view.getFloat32(at, true)},${view.getFloat32(at + 4, true)},${view.getFloat32(at + 8, true)}`;
    if (!corners.has(place)) corners.set(place, corners.size);
    return corners.get(place);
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
export function dropCollapsedTriangles(bytes) {
  const words = (at) => bytes.subarray(at, at + 12).join();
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
