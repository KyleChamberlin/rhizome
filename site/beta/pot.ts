// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { randomFrom } from './random.ts';
import { snowOnRim } from './snow.ts';
import { clay, earth } from './textures.ts';

const WALL = 0.75;
const LIP = 2.6;
const CUT_HALF_ANGLE = 1.2;
const GLAZES = ['#c96a45', '#e9dcc3', '#2f5d73', '#7c9a6a', '#e0a63a'];

export class Pot {
  constructor() {
    this.group = new THREE.Group();
    this.planes = [new THREE.Plane(), new THREE.Plane()];
    this.open = 0;
    this.soilShare = 1;
    this.glaze = 0;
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
    const mesh = (material, shadow = true) => {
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
    this.shown = { pot: true, soil: true };
    this.snow = 0;
    this.earthCut = mesh(this.earthInside, false);
    this.clayCut = mesh(this.clayInside, false);
    this.rimSnow = mesh(new THREE.MeshStandardMaterial({ color: '#dde7f6', roughness: 0.8, ...cut }), false);
    this.rimSnow.visible = false;
    this.stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0), this.stone, 80);
    this.stones.frustumCulled = false;
    this.group.add(this.stones);
  }
  snowed(amount) {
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
  useGlaze(number) {
    this.glaze = number % GLAZES.length;
    this.clay.color.set(GLAZES[this.glaze]);
    this.clayInside.color.set(GLAZES[this.glaze]).multiplyScalar(0.72);
  }
  get height() {
    return this.size.soil + LIP;
  }
  radius(y) {
    const { floor, opening } = this.size,
      share = Math.min(1, Math.max(0, y / this.height)),
      belly = Math.max(0, floor - opening) * 0.35;
    return (floor + (opening - floor) * share) / 2 + Math.sin(share * Math.PI) * belly;
  }
  set(size) {
    this.size = size;
    const { height } = this,
      steps = 18,
      outside = [new THREE.Vector2(0.01, -WALL)],
      inside = [];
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
        [
          [0.01, -1.45],
          [foot + 1.6, -1.45],
          [foot + 2.7, 0.1],
          [foot + 2.3, 0.15],
          [foot + 1.4, -0.85],
          [0.01, -0.85],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        96,
      ),
    );
    this.setSoil(this.soilShare);
  }
  replace(mesh, geometry) {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
  setSoil(share) {
    this.soilShare = share;
    const level = this.size.soil * share,
      rings = 9,
      around = 72,
      reach = this.radius(level),
      places = [],
      uvs = [],
      index = [],
      lump = (x, z) => Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.16 + Math.sin(x * 0.6 + z * 0.9) * 0.18;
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
  cut(open) {
    this.open = open;
    const { axis, pole } = this.size,
      half = open * CUT_HALF_ANGLE,
      earthStrips = [],
      clayStrips = [];
    for (const [i, side] of [1, -1].entries()) {
      const along = new THREE.Vector3(Math.sin(half) * side, 0, Math.cos(half)),
        facing = new THREE.Vector3(-Math.cos(half) * side, 0, Math.sin(half)),
        middle = axis * along.z;
      this.planes[i].setFromNormalAndCoplanarPoint(facing.clone().negate(), new THREE.Vector3(0, 0, axis));
      const reach = (r) => -middle + Math.sqrt(Math.max(0, middle * middle - axis * axis + r * r));
      const strip = (into, from, to, bottom, top) => {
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
        this.size.soil * this.soilShare,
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
  sheet(points) {
    const geometry = new THREE.BufferGeometry(),
      index = [];
    for (let i = 2; i < points.length; i += 2) if (!points[i].first) index.push(i - 2, i - 1, i, i, i - 1, i + 1);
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
