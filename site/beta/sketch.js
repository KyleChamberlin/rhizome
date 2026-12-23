// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { lattice, plantOpening } from './openings.js';

const radians = (degrees) => (degrees * Math.PI) / 180;
const share = (x) => Math.min(1, Math.max(0, x));
const upright = (geometry) => geometry.rotateX(Math.PI / 2);
export const turned = (points, around = 64) =>
  upright(
    new THREE.LatheGeometry(
      points.map(([r, z]) => new THREE.Vector2(r, z)),
      around,
    ),
  );
const solid = (...parts) => {
  const plain = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(flat.attributes))
      if (!['position', 'normal'].includes(name)) flat.deleteAttribute(name);
    return flat;
  });
  return mergeGeometries(plain);
};
const tube = (outer, inner, from, to, around) =>
  turned(
    [
      [inner, from],
      [outer, from],
      [outer, from],
      [outer, to],
      [outer, to],
      [inner, to],
      [inner, to],
      [inner, from],
    ],
    around,
  );

const pilot = (r, z) => {
  const outer = r - 5.2,
    lugs = [
      [0, 36],
      [120, 20],
      [240, 20],
    ].map(([at, wide]) => {
      const lug = new THREE.LatheGeometry(
        [
          [outer - 0.5, -2.5],
          [outer + 0.4, -2.5],
          [outer + 1.8, 2.5],
          [outer + 1.8, 2.5],
          [outer - 0.5, 2.5],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        12,
        radians(90 + at - wide / 2),
        radians(wide),
      );
      return upright(lug).translate(0, 0, z + 13);
    });
  return solid(tube(outer, outer - 3, z, z + 18), ...lugs);
};

const foot = (r, reach, axis) => {
  const disc = new THREE.Shape();
  disc.absarc(0, 0, reach, 0, Math.PI * 2);
  const most = Math.ceil(reach / 20);
  for (let i = -most; i <= most; i++)
    for (let j = -most; j <= most; j++) {
      const x = (i + 0.5 * Math.abs(j % 2)) * 20,
        y = j * 17.3;
      if (Math.hypot(x, y) > reach - 9 || Math.hypot(x - axis, y) < r + 21) continue;
      const hole = new THREE.Path();
      hole.absarc(x, y, 4, 0, Math.PI * 2, true);
      disc.holes.push(hole);
    }
  const plate = new THREE.ExtrudeGeometry(disc, { depth: 6, bevelEnabled: false, curveSegments: 48 });
  const boss = turned([
    [0, 6],
    [Math.min(r + 14, reach - Math.abs(axis) + 2), 6],
    [r, 22],
    [r, 22],
    [r - 8.2, 22],
  ]).translate(axis, 0, 0);
  return solid(plate, boss, pilot(r, 22).translate(axis, 0, 0));
};

const ACROSS = 6;
const UP = 32;

const shell = (config) => {
  const { pole_d, closed_back_deg, organic_seed, bark_relief, leaf_shape } = config,
    r = pole_d / 2,
    { bottom, tall, columns, rows, pitch, rowTall } = lattice(config),
    sides = 9,
    around = leaf_shape ? 2 * (ACROSS + UP) : sides * 4;
  const wave = (degrees) => Math.sin(radians(degrees));
  const along = (z) => share((z - bottom) / tall);
  const twist = (z) => Math.min(1, tall / (r * 5.4)) * (3.2 * wave(360 * along(z)) + 1.7 * wave(720 * along(z)));
  const relief = (a, z) =>
    bark_relief *
    wave(180 * along(z)) ** 2 *
    (0.5 + 0.29 * wave(5 * a + 480 * along(z) + organic_seed) + 0.21 * wave(9 * a - 620 * along(z) + 2 * organic_seed));
  const places = [],
    normals = [],
    index = [];
  const put = (x, z, inner, normal) => {
    const a = ((x - 0.5) * 360) / columns + twist(z),
      out = r - 0.18 - relief(a, z) - (inner ? 2.8 : 0),
      c = Math.cos(radians(a)),
      s = Math.sin(radians(a));
    places.push(out * c, out * s, z);
    if (normal) normals.push(-s * normal[0], c * normal[0], normal[1]);
    else normals.push(inner ? -c : c, inner ? -s : s, 0);
    return places.length / 3 - 1;
  };
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const v = wave(73 * row + 109 * column + organic_seed),
        w = wave(151 * row - 67 * column + organic_seed),
        h = rowTall * (0.78 + 0.035 * v),
        wide = Math.min(pitch - 7.3, h * 0.46) * (0.88 + 0.05 * (1 + w)),
        backAngle = Math.abs((((column * 360) / columns + 180) % 360) - 180),
        closed = closed_back_deg > 0 && backAngle < closed_back_deg / 2,
        { edge, leaf } = leaf_shape ? plantOpening(config, row, column, closed, ACROSS, UP) : { edge: [], leaf: [] };
      for (let k = 0; k < around && !leaf_shape; k++) {
        const side = Math.floor(k / sides),
          t = (k % sides) / sides,
          [x, y] = [
            [t, 0],
            [1, t],
            [1 - t, 1],
            [0, 1 - t],
          ][side],
          phi = Math.atan2(y - 0.5, x - 0.5),
          up = (1 + Math.sin(phi)) / 2,
          sway = Math.min(1, h / 50) * (0.55 * wave(360 * up + 90 * v) + 0.4 * v * (2 * up - 1)),
          half = (wide / 2) * Math.max(0, wave(180 * up)) ** 1.06;
        edge.push([column + x, bottom + (row + y) * rowTall]);
        leaf.push([
          column + 0.5 + (sway + (Math.cos(phi) >= 0 ? 1 : -1) * half) / pitch,
          bottom + (row + 0.5 + 0) * rowTall + (up - 0.5) * h + 0.55 * v,
        ]);
      }
      const rings = [false, true].map((inner) => [edge, leaf].map((ring) => ring.map(([x, z]) => put(x, z, inner))));
      const middle = leaf.map(([x, z], k) => {
        const [bx, bz] = leaf[(k + around - 1) % around],
          [cx, cz] = leaf[(k + 1) % around],
          dx = (cx - bx) * pitch,
          dz = cz - bz,
          size = Math.hypot(dx, dz) || 1;
        return [put(x, z, false, [-dz / size, dx / size]), put(x, z, true, [-dz / size, dx / size])];
      });
      const centres = closed
        ? [false, true].map((inner) => put(column + 0.5, bottom + (row + 0.5) * rowTall, inner))
        : [];
      for (let k = 0; k < around; k++) {
        const n = (k + 1) % around;
        for (const [inner, [outerRing, innerRing]] of rings.entries()) {
          const quad =
            leaf_shape && k < ACROSS / 2
              ? [outerRing[n], innerRing[n], innerRing[k], outerRing[k]]
              : [outerRing[k], outerRing[n], innerRing[n], innerRing[k]];
          if (inner) quad.reverse();
          index.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
          if (closed)
            index.push(
              ...(inner ? [innerRing[n], innerRing[k], centres[1]] : [innerRing[k], innerRing[n], centres[0]]),
            );
        }
        if (!closed) index.push(middle[k][0], middle[n][0], middle[n][1], middle[k][0], middle[n][1], middle[k][1]);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
};

export const tankOutline = ({ pole_d, reservoir_height: h }) => {
  const r = pole_d / 2,
    waist = (z) => {
      const t = share((z - 21) / (h - 21));
      return r - 1.1 * Math.sin(Math.PI * t) ** 2 * (0.72 + 0.28 * Math.sin(2 * Math.PI * t));
    },
    walls = Array.from({ length: 25 }, (_, i) => 21 + ((h - 21) * i) / 24);
  return [
    [r - 4.9, 0],
    [r, 0],
    ...walls.map((z) => [waist(z), z]),
    [r - 3.5, h],
    [r - 3.5, 27.2],
    [r - 8.5, 27.2],
    [5, 27.2 + (r - 13.5) / 0.92],
    [5, h - 11],
    [4, h - 10],
    [3, h - 11],
    [3, 18.7 + (r - 7.8) / 0.92],
    [r - 4.9, 18.7],
    [r - 4.9, 0],
  ];
};

const SHAPES = {
  anchor: ({ pole_d }, { anchor_d, anchor_x }) => foot(pole_d / 2, anchor_d / 2, anchor_x),
  base: ({ pole_d }, { base_h }) => solid(tube(pole_d / 2, pole_d / 2 - 3.8, 0, base_h), pilot(pole_d / 2, base_h)),
  section: (config) => {
    const r = config.pole_d / 2,
      top = config.section_length;
    return solid(tube(r, r - 4.9, 0, 21), shell(config), tube(r, r - 5, top - 9, top), pilot(r, top));
  },
  reservoir: (config) => turned(tankOutline(config)),
  lid: ({ pole_d }) => {
    const r = pole_d / 2,
      tab = upright(new THREE.CylinderGeometry(2, 2, 2.4, 20)).translate(r, 0, 1.2);
    return solid(
      turned([
        [0, 0],
        [r - 0.5, 0],
        [r, 0.5],
        [r, 2.4],
        [r - 3.8, 2.4],
        [r - 3.8, 6.8],
        [r - 6, 6.8],
        [r - 6, 2.4],
        [0, 2.4],
      ]),
      tab,
    );
  },
  test_male: ({ pole_d }) => {
    const r = pole_d / 2;
    return solid(tube(r, r - 8.2, 0, 3), pilot(r, 3));
  },
  test_female: ({ pole_d }) => tube(pole_d / 2, pole_d / 2 - 4.9, 0, 21),
  rod_guide: ({ pole_d, rod_d }) => {
    const reach = pole_d / 2 - 8.45,
      hub = rod_d / 2 + 0.6,
      spokes = [0, 120, 240].map((a) =>
        new THREE.BoxGeometry(reach - hub - 0.5, 3.4, 3.4).translate((reach + hub) / 2, 0, 1.7).rotateZ(radians(a)),
      );
    return solid(tube(reach, reach - 2, 0, 3.4), tube(hub + 2, hub, 0, 3.4), ...spokes);
  },
};
const NEEDS = {
  anchor: (c, d) => [c.pole_d, d.anchor_d, d.anchor_x],
  base: (c, d) => [c.pole_d, d.base_h],
  section: (c) => [c.pole_d, c.section_length, c.closed_back_deg, c.organic_seed, c.bark_relief, c.leaf_shape],
  reservoir: (c) => [c.pole_d, c.reservoir_height],
  lid: (c) => [c.pole_d],
  test_male: (c) => [c.pole_d],
  test_female: (c) => [c.pole_d],
  rod_guide: (c) => [c.pole_d, c.rod_d],
};

export class Sketchbook {
  constructor() {
    this.pages = new Map();
  }
  draw(id, { config, dimensions }) {
    const key = NEEDS[id](config, dimensions).join(),
      page = this.pages.get(id);
    if (page?.key === key) return page.geometry;
    page?.geometry.dispose();
    const geometry = SHAPES[id](config, dimensions);
    this.pages.set(id, { key, geometry });
    return geometry;
  }
}
