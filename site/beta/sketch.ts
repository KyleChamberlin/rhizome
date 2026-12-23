// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Config, Dimensions, PartId, Plan } from '../model.ts';
import { sure } from '../typed.ts';
import { lattice, plantOpening } from './openings.ts';

export type Outline = [radius: number, height: number][];

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const share = (x: number) => Math.min(1, Math.max(0, x));
const upright = (geometry: THREE.BufferGeometry) => geometry.rotateX(Math.PI / 2);
export const turned = (points: Outline, around = 64) =>
  upright(
    new THREE.LatheGeometry(
      points.map(([r, z]) => new THREE.Vector2(r, z)),
      around,
    ),
  );
const solid = (...parts: THREE.BufferGeometry[]) => {
  const plain = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(flat.attributes))
      if (!['position', 'normal'].includes(name)) flat.deleteAttribute(name);
    return flat;
  });
  return mergeGeometries(plain);
};
const tube = (outer: number, inner: number, from: number, to: number, around?: number) =>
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

const pilot = (r: number, z: number) => {
  const outer = r - 5.2,
    lugs = [
      [0, 36],
      [120, 20],
      [240, 20],
    ] satisfies [at: number, wide: number][],
    teeth = lugs.map(([at, wide]) => {
      const lug = new THREE.LatheGeometry(
        (
          [
            [outer - 0.5, -2.5],
            [outer + 0.4, -2.5],
            [outer + 1.8, 2.5],
            [outer + 1.8, 2.5],
            [outer - 0.5, 2.5],
          ] satisfies [number, number][]
        ).map(([x, y]) => new THREE.Vector2(x, y)),
        12,
        radians(90 + at - wide / 2),
        radians(wide),
      );
      return upright(lug).translate(0, 0, z + 13);
    });
  return solid(tube(outer, outer - 3, z, z + 18), ...teeth);
};

const funnel = (r: number, end: number) =>
  turned([
    [r, end - 9],
    [r, end],
    [r, end],
    [r - 9.4, end],
    [r - 9.4, end],
    [r - 9.4, end - 1.8],
    [r - 9.4, end - 1.8],
    [r - 2.8, end - 8.5],
    [r, end - 9],
  ]);

const foot = (r: number, reach: number, axis: number, rod: number) => {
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
      [Math.min(r + 14, reach - Math.abs(axis) + 2), 6],
      [r, 17],
      [r, 17],
      [r, 24],
      [r, 24],
      [r - 4.9, 24],
      [r - 4.9, 24],
      [r - 4.9, 6.1],
      [r - 4.9, 6.1],
      [0, 6.1],
    ]),
    posts = (rod ? [45, 135, 225, 315] : []).map((a) => {
      const deep = Math.min(6, r - 9.2 - rod);
      return new THREE.BoxGeometry(deep, 3.2, 9.4).translate(rod + deep / 2, 0, 10.7).rotateZ(radians(a));
    });
  return solid(plate, ...[boss, ...posts].map((part) => part.translate(axis, 0, 0)));
};

const ACROSS = 6;
const UP = 32;

const shell = (config: Config) => {
  const { pole_d, closed_back_deg, organic_seed, bark_relief, leaf_shape } = config,
    r = pole_d / 2,
    { bottom, tall, columns, rows, pitch, rowTall } = lattice(config),
    sides = 9,
    around = leaf_shape ? 2 * (ACROSS + UP) : sides * 4;
  const wave = (degrees: number) => Math.sin(radians(degrees));
  const along = (z: number) => share((z - bottom) / tall);
  const twist = (z: number) =>
    Math.min(1, tall / (r * 5.4)) * (3.2 * wave(360 * along(z)) + 1.7 * wave(720 * along(z)));
  const relief = (a: number, z: number) =>
    bark_relief *
    wave(180 * along(z)) ** 2 *
    (0.5 + 0.29 * wave(5 * a + 480 * along(z) + organic_seed) + 0.21 * wave(9 * a - 620 * along(z) + 2 * organic_seed));
  const places: number[] = [],
    normals: number[] = [],
    index: number[] = [];
  const pair = <T>(make: (inner: boolean) => T): [outer: T, inner: T] => [make(false), make(true)];
  const put = (x: number, z: number, inner: boolean, normal?: [number, number]) => {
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
          corners = [
            [t, 0],
            [1, t],
            [1 - t, 1],
            [0, 1 - t],
          ] satisfies [number, number][],
          [x, y] = sure(corners[side]),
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
      const rings = pair((inner) => {
        const placed = (ring: typeof leaf) => ring.map(([x, z]) => put(x, z, inner));
        return [placed(edge), placed(leaf)] satisfies [number[], number[]];
      });
      const middle = leaf.map(([x, z], k): [number, number] => {
        const [bx, bz] = sure(leaf[(k + around - 1) % around]),
          [cx, cz] = sure(leaf[(k + 1) % around]),
          dx = (cx - bx) * pitch,
          dz = cz - bz,
          size = Math.hypot(dx, dz) || 1;
        return [put(x, z, false, [-dz / size, dx / size]), put(x, z, true, [-dz / size, dx / size])];
      });
      const centres = closed ? pair((inner) => put(column + 0.5, bottom + (row + 0.5) * rowTall, inner)) : null;
      for (let k = 0; k < around; k++) {
        const n = (k + 1) % around;
        for (const [inner, [outerRing, innerRing]] of rings.entries()) {
          const from = sure(outerRing[k]),
            to = sure(outerRing[n]),
            innerFrom = sure(innerRing[k]),
            innerTo = sure(innerRing[n]),
            quad: [number, number, number, number] =
              leaf_shape && k < ACROSS / 2 ? [to, innerTo, innerFrom, from] : [from, to, innerTo, innerFrom];
          if (inner) quad.reverse();
          index.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
          if (centres) index.push(...(inner ? [innerTo, innerFrom, centres[1]] : [innerFrom, innerTo, centres[0]]));
        }
        if (closed) continue;
        const [a, b] = sure(middle[k]),
          [c, d] = sure(middle[n]);
        index.push(a, c, d, a, d, b);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
};

const ENGAGED = 18;
export const TANK_FLOOR = 23;
export const tankOutline = ({ pole_d, reservoir_height }: Config): Outline => {
  const r = pole_d / 2,
    top = reservoir_height + ENGAGED,
    waist = (z: number) => {
      const t = share((z - 23) / (top - 23));
      return r - 1.1 * Math.sin(Math.PI * t) ** 2 * (0.72 + 0.28 * Math.sin(2 * Math.PI * t));
    },
    walls = Array.from({ length: 25 }, (_, i) => 22.1 + ((top - 22.1) * i) / 24);
  return [
    [r - 8.2, 0],
    [r - 5.2, 0],
    [r - 5.2, 0],
    [r - 5.2, 16.9],
    ...walls.map((z): [number, number] => [waist(z), z]),
    [r - 3.5, top],
    [r - 3.5, TANK_FLOOR],
    [r - 8.5, TANK_FLOOR],
    [5, TANK_FLOOR + (r - 13.5) / 0.92],
    [5, top - 11],
    [4, top - 10],
    [3, top - 11],
    [3, 18.3 + (r - 11.2) / 0.92],
    [r - 8.2, 18.3],
    [r - 8.2, 0],
  ];
};

const SHAPES: Record<PartId, (config: Config, dimensions: Dimensions) => THREE.BufferGeometry> = {
  anchor: ({ pole_d, reinforcement, rod_d }, { anchor_d, anchor_x }) =>
    foot(pole_d / 2, anchor_d / 2, anchor_x, reinforcement ? rod_d / 2 + 0.6 : 0),
  base: ({ pole_d }, { base_h }) => {
    const r = pole_d / 2;
    return solid(tube(r, r - 4.9, 0, 19), tube(r, r - 3.8, 19, base_h - 5), funnel(r, base_h), pilot(r, base_h));
  },
  section: (config) => {
    const r = config.pole_d / 2,
      top = config.section_length;
    return solid(tube(r, r - 4.9, 0, 21), shell(config), funnel(r, top), pilot(r, top));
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
      wing = (long: number, from: number, to: number) =>
        new THREE.BoxGeometry(long - hub - 0.5, 6, to - from).translate((long + hub) / 2, 0, (from + to) / 2),
      wings = [0, 90, 180, 270].flatMap((a) =>
        [wing(reach, 0, 2.6), wing(reach - 1.2, 2.6, 6)].map((part) => part.rotateZ(radians(a))),
      );
    return solid(tube(hub + 2, hub, 0, 6), ...wings);
  },
};
const NEEDS: Record<PartId, (config: Config, dimensions: Dimensions) => number[]> = {
  anchor: (c, d) => [c.pole_d, d.anchor_d, d.anchor_x, c.reinforcement ? c.rod_d : 0],
  base: (c, d) => [c.pole_d, d.base_h],
  section: (c) => [c.pole_d, c.section_length, c.closed_back_deg, c.organic_seed, c.bark_relief, c.leaf_shape],
  reservoir: (c) => [c.pole_d, c.reservoir_height],
  lid: (c) => [c.pole_d],
  test_male: (c) => [c.pole_d],
  test_female: (c) => [c.pole_d],
  rod_guide: (c) => [c.pole_d, c.rod_d],
};

export class Sketchbook {
  pages = new Map<PartId, { key: string; geometry: THREE.BufferGeometry }>();
  draw(id: PartId, { config, dimensions }: Plan) {
    const key = NEEDS[id](config, dimensions).join(),
      page = this.pages.get(id);
    if (page?.key === key) return page.geometry;
    page?.geometry.dispose();
    const geometry = SHAPES[id](config, dimensions);
    this.pages.set(id, { key, geometry });
    return geometry;
  }
}
