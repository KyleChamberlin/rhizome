// SPDX-License-Identifier: MIT
import { zlibSync } from 'fflate';

const TURN = 0.6;
const TILT = 0.45;
const LIGHT = [-0.45, 0.62, 0.64];
const SMOOTHING = 2;

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const bytes = new Uint8Array(12 + data.length),
    view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(type), 4);
  bytes.set(data, 8);
  view.setUint32(8 + data.length, crc(bytes.subarray(4, 8 + data.length)));
  return bytes;
};
const png = (width, height, rgba) => {
  const header = new Uint8Array(13),
    rows = new Uint8Array(height * (1 + width * 4));
  new DataView(header.buffer).setUint32(0, width);
  new DataView(header.buffer).setUint32(4, height);
  header.set([8, 6], 8);
  for (let y = 0; y < height; y++) rows.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (1 + width * 4) + 1);
  const parts = [
      Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
      chunk('IHDR', header),
      chunk('IDAT', zlibSync(rows)),
      chunk('IEND', new Uint8Array()),
    ],
    file = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
};

export function drawPart({ points, triangles }, [red, green, blue], side = 240) {
  const size = side * SMOOTHING,
    [ct, st, cu, su] = [Math.cos(TURN), Math.sin(TURN), Math.cos(TILT), Math.sin(TILT)],
    seen = points.map(([x, y, z]) => {
      const across = x * ct - y * st,
        away = x * st + y * ct;
      return [across, z * cu + away * su, z * su - away * cu];
    });
  const span = [0, 1].map((axis) => {
      let [low, high] = [Infinity, -Infinity];
      for (const point of seen) {
        low = Math.min(low, point[axis]);
        high = Math.max(high, point[axis]);
      }
      return [low, high];
    }),
    scale = (size * 0.92) / Math.max(...span.map(([low, high]) => high - low)),
    [mx, my] = span.map(([low, high]) => (low + high) / 2),
    screen = seen.map(([x, y, z]) => [size / 2 + (x - mx) * scale, size / 2 - (y - my) * scale, z]),
    depth = new Float32Array(size * size).fill(-Infinity),
    shade = new Float32Array(size * size);
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => screen[triangles[i + k]]),
      area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    const [p, q, r] = [0, 1, 2].map((k) => seen[triangles[i + k]]),
      u = q.map((value, k) => value - p[k]),
      v = r.map((value, k) => value - p[k]),
      normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long = Math.hypot(...normal) || 1,
      lit =
        0.42 +
        0.58 *
          Math.max(
            0,
            normal.reduce((sum, value, k) => sum + (value / long) * LIGHT[k], 0),
          ),
      [x0, x1] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0])],
      [y0, y1] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    for (let y = Math.max(0, Math.ceil(y0)); y <= Math.min(size - 1, y1); y++)
      for (let x = Math.max(0, Math.ceil(x0)); x <= Math.min(size - 1, x1); x++) {
        const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area,
          t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const near = a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]),
          at = y * size + x;
        if (near <= depth[at]) continue;
        depth[at] = near;
        shade[at] = lit;
      }
  }
  const rgba = new Uint8Array(side * side * 4),
    share = SMOOTHING ** 2;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      let [light, covered] = [0, 0];
      for (let k = 0; k < share; k++) {
        const at = (y * SMOOTHING + Math.floor(k / SMOOTHING)) * size + x * SMOOTHING + (k % SMOOTHING);
        if (depth[at] === -Infinity) continue;
        light += shade[at];
        covered++;
      }
      if (!covered) continue;
      const mean = light / covered;
      rgba.set([red * mean, green * mean, blue * mean, (255 * covered) / share].map(Math.round), (y * side + x) * 4);
    }
  return png(side, side, rgba);
}
