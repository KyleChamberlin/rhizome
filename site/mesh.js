// SPDX-License-Identifier: MIT
export function readMesh(stl) {
  const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength),
    count = view.getUint32(80, true),
    places = new Map(),
    points = [],
    triangles = new Uint32Array(count * 3),
    low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * 3; i++) {
    const at = 84 + 50 * Math.floor(i / 3) + 12 + 12 * (i % 3),
      point = [0, 4, 8].map((axis) => view.getFloat32(at + axis, true)),
      key = point.join();
    let index = places.get(key);
    if (index === undefined) {
      index = points.length;
      places.set(key, index);
      points.push(point);
      for (const [axis, value] of point.entries()) {
        low[axis] = Math.min(low[axis], value);
        high[axis] = Math.max(high[axis], value);
      }
    }
    triangles[i] = index;
  }
  return { points, triangles, low, high };
}
