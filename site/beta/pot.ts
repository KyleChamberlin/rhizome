// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { sure } from '../typed.ts';
import { randomFrom } from './random.ts';
import type { Shown } from './saved.ts';
import { snowOnRim } from './snow.ts';
import { clay, earth } from './textures.ts';

const WALL = 0.75;
const LIP = 2.6;
const CUT_HALF_ANGLE = 1.2;
const IN_THE_TUBE = 3;
const BELOW_THE_RIM = 0.8;
const GLAZES = ['#c96a45', '#e9dcc3', '#2f5d73', '#7c9a6a', '#e0a63a'] satisfies [string, ...string[]];

export interface PotSize {
  floor: number;
  opening: number;
  soil: number;
  axis: number;
  pole: number;
}
type Surface = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
interface Rim {
  x: number;
  y: number;
  z: number;
  t: number;
  facing: THREE.Vector3;
  first: boolean;
}

export class Pot {
  group = new THREE.Group();
  planes: [THREE.Plane, THREE.Plane] = [new THREE.Plane(), new THREE.Plane()];
  open = 0;
  soilShare = 1;
  glaze = 0;
  snow = 0;
  shown: Pick<Shown, 'pot' | 'soil'> = { pot: true, soil: true };
  size: PotSize | undefined;
  clay: THREE.MeshStandardMaterial;
  clayInside: THREE.MeshStandardMaterial;
  earth: THREE.MeshStandardMaterial;
  earthInside: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  body: Surface;
  saucer: Surface;
  top: Surface;
  side: Surface;
  earthCut: Surface;
  clayCut: Surface;
  rimSnow: Surface;
  stones: THREE.InstancedMesh<THREE.IcosahedronGeometry, THREE.MeshStandardMaterial>;
  constructor() {
    const cut = { clippingPlanes: this.planes, clipIntersection: true, clipShadows: true },
      bump = clay(),
      ground = earth();
    this.clay = new THREE.MeshStandardMaterial({
      color: GLAZES[0],
      roughness: 0.82,
      bumpMap: bump,
      bumpScale: 1.4,
      side: THREE.DoubleSide,
      ...cut,
    });
    this.clayInside = new THREE.MeshStandardMaterial({ color: '#a34f31', roughness: 0.95, side: THREE.DoubleSide });
    this.earth = new THREE.MeshStandardMaterial({ map: ground, bumpMap: ground, bumpScale: 3, roughness: 1, ...cut });
    this.earthInside = new THREE.MeshStandardMaterial({ map: ground, roughness: 1, side: THREE.DoubleSide });
    this.stone = new THREE.MeshStandardMaterial({ color: '#efe8d8', roughness: 0.9, ...cut });
    const mesh = (material: THREE.MeshStandardMaterial, shadow = true): Surface => {
      const made = new THREE.Mesh(new THREE.BufferGeometry(), material);
      made.castShadow = shadow;
      made.receiveShadow = true;
      this.group.add(made);
      return made;
    };
    this.body = mesh(this.clay);
    this.saucer = mesh(this.clay);
    this.top = mesh(this.earth, false);
    this.side = mesh(this.earth);
    this.earthCut = mesh(this.earthInside, false);
    this.clayCut = mesh(this.clayInside, false);
    this.rimSnow = mesh(new THREE.MeshStandardMaterial({ color: '#dde7f6', roughness: 0.8, ...cut }), false);
    this.rimSnow.visible = false;
    this.stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0), this.stone, 80);
    this.stones.frustumCulled = false;
    this.group.add(this.stones);
  }
  snowed(amount: number) {
    this.snow = amount;
    this.rimSnow.scale.y = Math.max(0.01, amount);
    this.dress();
  }
  dress() {
    const { pot, soil } = this.shown,
      filled = soil && this.soilShare > 0.01,
      cut = this.open > 0.01;
    this.body.visible = pot;
    this.saucer.visible = pot;
    this.rimSnow.visible = pot && this.snow > 0;
    this.clayCut.visible = pot && cut;
    this.top.visible = filled;
    this.stones.visible = filled;
    this.earthCut.visible = filled && cut;
    this.side.visible = filled && !pot;
  }
  nextGlaze() {
    this.useGlaze(this.glaze + 1);
  }
  useGlaze(number: number) {
    this.glaze = number % GLAZES.length;
    const color = GLAZES[this.glaze];
    if (color === undefined) return;
    this.clay.color.set(color);
    this.clayInside.color.set(color).multiplyScalar(0.72);
  }
  get height() {
    return sure(this.size, 'The pot size').soil + LIP;
  }
  radius(y: number) {
    const { floor, opening } = sure(this.size, 'The pot size'),
      share = Math.min(1, Math.max(0, y / this.height)),
      belly = Math.max(0, floor - opening) * 0.35;
    return (floor + (opening - floor) * share) / 2 + Math.sin(share * Math.PI) * belly;
  }
  set(size: PotSize) {
    this.size = size;
    const { height } = this,
      steps = 18,
      outside = [new THREE.Vector2(0.01, -WALL)],
      inside: THREE.Vector2[] = [];
    for (let i = 0; i <= steps; i++) {
      const y = (i / steps) * (height - 2.2);
      outside.push(new THREE.Vector2(this.radius(y) + WALL, i ? y : -WALL));
      inside.unshift(new THREE.Vector2(this.radius((i / steps) * height), (i / steps) * height));
    }
    const edge = this.radius(height) + WALL;
    outside.push(
      new THREE.Vector2(edge + 0.55, height - 2.1),
      new THREE.Vector2(edge + 0.65, height - 0.25),
      new THREE.Vector2(edge + 0.35, height + 0.12),
    );
    this.replace(this.body, new THREE.LatheGeometry([...outside, ...inside, new THREE.Vector2(0.01, 0)], 96));
    this.replace(this.rimSnow, snowOnRim(this.radius(height), edge + 0.4));
    this.rimSnow.position.y = height + 0.05;
    const foot = this.radius(0) + WALL;
    this.replace(
      this.saucer,
      new THREE.LatheGeometry(
        (
          [
            [0.01, -1.45],
            [foot + 1.6, -1.45],
            [foot + 2.7, 0.1],
            [foot + 2.3, 0.15],
            [foot + 1.4, -0.85],
            [0.01, -0.85],
          ] satisfies [number, number][]
        ).map(([x, y]) => new THREE.Vector2(x, y)),
        96,
      ),
    );
    this.setSoil(this.soilShare);
  }
  replace(mesh: Surface, geometry: THREE.BufferGeometry) {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
  setSoil(share: number) {
    this.soilShare = share;
    const { soil, axis, pole } = sure(this.size, 'The pot size'),
      level = soil * share,
      rings = 28,
      around = 72,
      reach = this.radius(level),
      places: number[] = [],
      uvs: number[] = [],
      index: number[] = [],
      dip = (x: number, z: number) => {
        const away = Math.hypot(x, z - axis) - pole;
        return away < 0 ? IN_THE_TUBE : BELOW_THE_RIM * Math.max(0, 1 - Math.max(0, away - 0.5) / 1.5);
      },
      lump = (x: number, z: number) =>
        Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.16 + Math.sin(x * 0.6 + z * 0.9) * 0.18 - dip(x, z);
    for (let ring = 0; ring <= rings; ring++)
      for (let i = 0; i <= around; i++) {
        const r = (ring / rings) * reach,
          x = Math.cos((i / around) * Math.PI * 2) * r,
          z = Math.sin((i / around) * Math.PI * 2) * r;
        places.push(x, level + (ring === rings ? 0 : lump(x, z)), z);
        uvs.push(x / 14, z / 14);
        if (ring < rings && i < around) {
          const a = ring * (around + 1) + i,
            b = a + around + 1;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    const top = new THREE.BufferGeometry();
    top.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
    top.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    top.setIndex(index);
    top.computeVertexNormals();
    this.replace(this.top, top);
    this.replace(
      this.side,
      new THREE.LatheGeometry(
        Array.from({ length: 13 }, (_, i) => new THREE.Vector2(this.radius((i / 12) * level), (i / 12) * level)),
        96,
      ),
    );
    const random = randomFrom(8),
      matrix = new THREE.Matrix4();
    for (let i = 0; i < this.stones.count; i++) {
      const turn = random() * 6.283,
        r = Math.sqrt(random()) * reach * 0.94,
        x = Math.cos(turn) * r,
        z = Math.sin(turn) * r;
      matrix
        .makeScale(0.5 + random(), 0.4 + random() * 0.6, 0.5 + random())
        .setPosition(x, level + lump(x, z) + 0.1, z);
      this.stones.setMatrixAt(i, matrix);
    }
    this.stones.instanceMatrix.needsUpdate = true;
    this.cut(this.open);
  }
  cut(open: number) {
    this.open = open;
    const { axis, pole, soil } = sure(this.size, 'The pot size'),
      half = open * CUT_HALF_ANGLE,
      earthStrips: Rim[] = [],
      clayStrips: Rim[] = [];
    for (const [i, plane] of this.planes.entries()) {
      const side = i ? -1 : 1,
        along = new THREE.Vector3(Math.sin(half) * side, 0, Math.cos(half)),
        facing = new THREE.Vector3(-Math.cos(half) * side, 0, Math.sin(half)),
        middle = axis * along.z;
      plane.setFromNormalAndCoplanarPoint(facing.clone().negate(), new THREE.Vector3(0, 0, axis));
      const reach = (r: number) => -middle + Math.sqrt(Math.max(0, middle * middle - axis * axis + r * r));
      const strip = (
        into: Rim[],
        from: (y: number) => number,
        to: (y: number) => number,
        bottom: number,
        top: number,
      ) => {
        for (let step = 0; step <= 20; step++) {
          const y = bottom + ((top - bottom) * step) / 20;
          for (const t of [from(y), to(y)])
            into.push({ x: along.x * t, y, z: axis + along.z * t, t, facing, first: step === 0 });
        }
      };
      strip(
        earthStrips,
        () => pole * 0.98,
        (y) => reach(this.radius(y)),
        0,
        soil * this.soilShare,
      );
      strip(
        clayStrips,
        (y) => reach(this.radius(y)),
        (y) => reach(this.radius(y) + WALL),
        0,
        this.height,
      );
      strip(
        clayStrips,
        () => 0,
        () => reach(this.radius(0) + WALL),
        -WALL,
        0,
      );
    }
    this.replace(this.earthCut, this.sheet(earthStrips));
    this.replace(this.clayCut, this.sheet(clayStrips));
    this.dress();
  }
  sheet(points: Rim[]) {
    const geometry = new THREE.BufferGeometry(),
      index: number[] = [];
    for (const [i, { first }] of points.entries())
      if (i % 2 === 0 && !first) index.push(i - 2, i - 1, i, i, i - 1, i + 1);
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        points.flatMap((p) => [p.x, p.y, p.z]),
        3,
      ),
    );
    geometry.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        points.flatMap((p) => p.facing.toArray()),
        3,
      ),
    );
    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        points.flatMap((p) => [p.t / 14, p.y / 14]),
        2,
      ),
    );
    geometry.setIndex(index);
    return geometry;
  }
}
