// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { pebblesFit } from '../growing.ts';
import { howTo, type Step, type StepId, stickLength } from '../how-to.ts';
import type { PartId, Plan } from '../model.ts';
import { entriesOf, sure } from '../typed.ts';
import { ACTS, type BuildState, startOf } from './acts.ts';
import type { Garden } from './garden.ts';
import { color } from './identity.ts';
import { CAD_SCALE, LOCK_TURN, type Pole } from './pole.ts';
import { type Outline, tankOutline } from './sketch.ts';
import type { Sound } from './sound.ts';
import type { Stage, View } from './stage.ts';
import { cord, pool, poolOutline, WICK_SIDES, WICK_STEPS } from './watering.ts';

const DROP_MM = 150;
const LANDS = 0.62;
const GLASS = 9;
const CUTTING = 9;
const CRUMBS = 46;
const ROCKS = 90;
const ROCK_GAP = 2.7;
const PLATE_TOP = 0.4;
const RING = 21;
const PLATE = 3;
const ENGAGED = 1.8;
const TURNING: (keyof BuildState)[] = ['rings', 'tube', 'sections', 'tank'];
const LAYING: (keyof BuildState)[] = ['foot', 'stick', 'stones', 'guides', 'lid'];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const random = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
const smooth = (t: number) => t * t * (3 - 2 * t);
const drop = (share: number) => ({
  height: DROP_MM * (1 - smooth(clamp(share / LANDS))),
  turned: 1 - smooth(clamp((share - LANDS) / (1 - LANDS))),
});
const upright = () => {
  const group = new THREE.Group();
  group.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  group.scale.setScalar(CAD_SCALE);
  return group;
};
const section = (outline: Outline) =>
  new THREE.ShapeGeometry(
    [1, -1].map(
      (side) => new THREE.Shape(outline.map(([r, z]) => new THREE.Vector2(side * r * CAD_SCALE, z * CAD_SCALE))),
    ),
  );
const swap = (mesh: THREE.Mesh, geometry: THREE.BufferGeometry) => {
  mesh.geometry.dispose();
  mesh.geometry = geometry;
};

type Made<M extends THREE.Material = THREE.MeshStandardMaterial> = THREE.Mesh<THREE.BufferGeometry, M>;
interface Fall {
  kind: keyof Builder['stuff'];
  share: number;
  from: number;
  to: number;
  near: number;
  far: number;
}

const mesh = <M extends THREE.Material>(material: M, shadow = true) => {
  const made = new THREE.Mesh(new THREE.BufferGeometry(), material);
  made.castShadow = shadow;
  made.receiveShadow = true;
  return made;
};

export class Builder {
  garden: Garden;
  stage: Stage;
  sound: Sound;
  run = 0;
  plan: Plan | undefined;
  steps: Step[] = [];
  at: number | undefined;
  last: Partial<Record<keyof BuildState | 'trial', number>> = {};
  group = new THREE.Group();
  bench = new THREE.Group();
  rings = upright();
  lower: Made<Pole['solid']>;
  upper: Made<Pole['solid']>;
  upperMark: Made;
  longMark: Made;
  shortMark: Made;
  turning = new THREE.Group();
  trial = new THREE.Group();
  tank = upright();
  cut = new THREE.Plane(new THREE.Vector3(0, 0, -1));
  tankBody: Made;
  tankWater: Made;
  tankFace: Made;
  waterFace: Made;
  tankWick: Made<Pole['cotton']>;
  glass: Made<THREE.MeshPhysicalMaterial>;
  glassRadius: number | undefined;
  caught: Made<Pole['water']>;
  ties: Made;
  tieBands: Made | undefined;
  stream: Made<Pole['water']>;
  crumbs: THREE.InstancedMesh<THREE.IcosahedronGeometry, THREE.MeshStandardMaterial>;
  rocks: THREE.InstancedMesh<THREE.IcosahedronGeometry, THREE.MeshStandardMaterial>;
  stuff: Record<'moss' | 'pebbles' | 'soil' | 'water', THREE.MeshStandardMaterial>;
  constructor(garden: Garden, sound: Sound) {
    this.garden = garden;
    this.stage = garden.stage;
    this.sound = sound;
    const { pole, pot } = garden;
    this.lower = mesh(pole.solid);
    this.upper = mesh(pole.solid);
    this.upperMark = mesh(new THREE.MeshStandardMaterial({ color: color('ink') }), false);
    this.longMark = mesh(this.upperMark.material, false);
    this.shortMark = mesh(this.upperMark.material, false);
    this.lower.rotation.x = Math.PI;
    this.lower.position.z = RING;
    this.upper.rotation.x = Math.PI;
    this.upper.position.z = PLATE;
    this.turning.add(this.upper, this.upperMark);
    this.rings.add(this.lower, this.longMark, this.shortMark, this.turning);
    this.tank.position.y = GLASS;
    const halved = (options: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, clippingPlanes: [this.cut], ...options });
    this.tankBody = mesh(halved({ color: '#c9dedb', roughness: 0.5 }));
    this.tankWater = mesh(halved({ color: '#4fc3dd', roughness: 0.2 }), false);
    this.tankFace = mesh(new THREE.MeshStandardMaterial({ color: '#f3f8f5', side: THREE.DoubleSide }), false);
    this.waterFace = mesh(new THREE.MeshStandardMaterial({ color: '#7fd4e6', side: THREE.DoubleSide }), false);
    for (const face of [this.tankFace, this.waterFace]) face.position.y = GLASS;
    this.waterFace.position.z = -0.01;
    this.tankWick = mesh(pole.cotton);
    this.tank.add(this.tankBody, this.tankWater, this.tankWick);
    this.glass = mesh(
      new THREE.MeshPhysicalMaterial({
        color: '#e8f6f4',
        transparent: true,
        opacity: 0.3,
        roughness: 0.05,
        clearcoat: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      false,
    );
    this.caught = mesh(pole.water, false);
    this.trial.add(this.tank, this.tankFace, this.waterFace, this.glass, this.caught);
    this.bench.add(this.rings, this.trial);
    this.ties = mesh(new THREE.MeshStandardMaterial({ color: '#b98a4e', roughness: 1 }));
    this.stream = mesh(pole.water, false);
    this.crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 1), pole.mossy, CRUMBS);
    this.crumbs.frustumCulled = false;
    this.rocks = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 2),
      new THREE.MeshStandardMaterial({ color: '#a39c8f', roughness: 0.8 }),
      ROCKS,
    );
    this.rocks.castShadow = true;
    this.rocks.receiveShadow = true;
    this.rocks.frustumCulled = false;
    this.stuff = {
      moss: pole.mossy,
      pebbles: new THREE.MeshStandardMaterial({ color: '#a8674a', roughness: 0.95 }),
      soil: pot.earthInside,
      water: pole.water,
    };
    this.group.add(this.bench, this.ties, this.stream, this.crumbs, this.rocks);
    this.group.visible = false;
  }
  open(plan: Plan) {
    this.plan = plan;
    this.steps = howTo(plan);
    this.garden.holdPot();
    this.build();
    this.group.visible = true;
  }
  settle() {
    this.bench.position.y = this.stage.ground(this.bench.position);
  }
  close() {
    if (!this.group.visible) return;
    this.run++;
    this.group.visible = false;
    this.garden.pot.setSoil(1);
  }
  build() {
    const { garden } = this,
      plan = sure(this.plan, 'The plan'),
      { config } = plan,
      { pole, pot, plant } = garden,
      r = config.pole_d / 2,
      small = r * CAD_SCALE,
      side = Math.max(pot.radius(pot.height), pot.radius(0) + 3) + small + 9;
    this.bench.position.set(side, 0, 5);
    this.settle();
    this.lower.geometry = pole.geometry('test_female', plan);
    this.upper.geometry = pole.geometry('test_male', plan);
    this.cut.constant = this.bench.position.z;
    this.tankBody.geometry = pole.geometry('reservoir', plan);
    swap(this.tankFace, section(tankOutline(config)));
    this.turning.position.z = RING;
    const mark = (into: Made, tall: number, degrees: number, from: number) => {
      const turn = THREE.MathUtils.degToRad(degrees);
      swap(into, new THREE.BoxGeometry(0.8, 1.8, tall));
      into.position.set(Math.cos(turn) * r, Math.sin(turn) * r, from + tall / 2);
      into.rotation.z = turn;
    };
    mark(this.upperMark, 2.6, 180, 0.4);
    mark(this.longMark, 6, 180, RING - 6);
    mark(this.shortMark, 3, 215, RING - 3);
    swap(this.tankWick, cord(config, 'hanging'));
    const wide = small - 0.62;
    swap(
      this.glass,
      new THREE.LatheGeometry(
        (
          [
            [0, 0.02],
            [wide * 0.8, 0.02],
            [wide, GLASS],
            [wide - 0.18, GLASS],
            [wide * 0.8 - 0.2, 0.7],
            [0, 0.7],
          ] satisfies Outline
        ).map(([x, y]) => new THREE.Vector2(x, y)),
        48,
      ),
    );
    this.glassRadius = wide * 0.8 - 0.24;
    swap(this.stream, new THREE.CylinderGeometry(0.22, 0.16, 1, 12).translate(0, 0.5, 0));
    const soil = config.soil_height * CAD_SCALE,
      middle = new THREE.Vector3(0, 0, garden.axis),
      band = (high: number) => {
        const stem = plant.stemPoint(high),
          front = stem.z - garden.axis + 0.55,
          back = small + 0.12;
        return new THREE.CatmullRomCurve3(
          Array.from({ length: 28 }, (_, i) => {
            const turn = (i / 28) * Math.PI * 2,
              ahead = Math.cos(turn) > 0 ? Math.cos(turn) ** 3 : 0,
              reach = back + (front - back) * ahead;
            return new THREE.Vector3(
              Math.sin(turn) * back + stem.x * ahead,
              soil + high + Math.cos(turn) * 0.25,
              middle.z + Math.cos(turn) * reach,
            );
          }),
          true,
        );
      };
    swap(this.ties, new THREE.TubeGeometry(band(3), 90, 0.13, 6, true));
    this.tieBands ??= new THREE.Mesh(new THREE.BufferGeometry(), this.ties.material);
    this.ties.add(this.tieBands);
    swap(this.tieBands, new THREE.TubeGeometry(band(6.4), 90, 0.13, 6, true));
  }
  async play(at: number) {
    const run = ++this.run,
      { stage } = this,
      plan = sure(this.plan, 'The plan'),
      state = startOf(plan);
    for (const { id } of this.steps.slice(0, at)) this.finish(state, id);
    this.at = at;
    this.last = {};
    this.draw(state);
    await stage.play(650, () => {});
    for (const { time, to } of ACTS[sure(this.steps[at], 'The step').id](state, plan.config)) {
      if (run !== this.run) return;
      const from = { ...state };
      await stage.play(
        time,
        (t) => {
          if (run !== this.run) return;
          for (const [key, end] of entriesOf(to)) state[key] = from[key] + (end - from[key]) * t;
          this.draw(state);
        },
        { ease: (t) => t },
      );
      if (run !== this.run) return;
      this.hear(from, to);
    }
  }
  finish(state: BuildState, id: StepId) {
    for (const { to } of ACTS[id](state, sure(this.plan, 'The plan').config)) Object.assign(state, to);
  }
  hear(from: BuildState, to: Partial<BuildState>) {
    const grew = (keys: (keyof BuildState)[]) =>
      keys.some((key) => {
        const end = to[key];
        return end !== undefined && end > from[key];
      });
    if (grew(TURNING)) {
      this.stage.shake = 0.35;
      this.sound.snap();
    } else if (grew(LAYING)) this.sound.tick();
  }
  changed(name: keyof Builder['last'], value: number) {
    if (this.last[name] === value) return false;
    this.last[name] = value;
    return true;
  }
  draw(state: BuildState) {
    const { garden } = this,
      plan = sure(this.plan, 'The plan'),
      { config } = plan,
      { pole, pot, plant } = garden,
      extras = sure(pole.extras, 'The stuffing'),
      count = { section: 0, rod_guide: 0 },
      missing = (config.section_count - Math.ceil(state.sections)) * config.section_length,
      { id } = sure(this.steps[sure(this.at, 'The scene')], 'The step');
    const share: Partial<Record<PartId, () => number>> = {
      anchor: () => state.foot,
      base: () => state.tube,
      section: () => clamp(state.sections - count.section++),
      rod_guide: () => clamp(state.guides - count.rod_guide++),
      reservoir: () => state.tank,
      lid: () => state.lid,
    };
    for (const node of pole.nodes) {
      const done = sure(share[node.id], `A share for ${node.id}`)(),
        { height, turned } = drop(done),
        sinks = ['reservoir', 'lid'].includes(node.id) ? missing : 0;
      node.joint.visible = done > 0;
      pole.lift(node, height - sinks, ['base', 'section', 'reservoir'].includes(node.id) ? turned : 0);
    }
    for (const [i, filling] of extras.moss.entries())
      this.stuffTo(filling, clamp(state.moss - i), filling.userData.from);
    this.stuffTo(extras.filling, state.filling, extras.filling.userData.from);
    this.stuffTo(extras.cap, state.cap, extras.cap.userData.from);
    extras.cap.position.z -= missing;
    extras.wick.visible = state.wick > 0;
    extras.water.visible = state.water > 0;
    if (state.water > 0 && this.changed('water', state.water)) swap(extras.water, pool(config, state.water));
    if (extras.stick) {
      const full = stickLength(config),
        tall = stickLength({ ...config, section_count: state.reach });
      extras.stick.visible = state.stick > 0;
      extras.stick.scale.y = tall / full;
      extras.stick.position.z = 3 + tall / 2 + (1 - smooth(state.stick)) * tall * 0.9;
    }
    this.rocks.visible = state.stones > 0 && state.cut > 0;
    if (this.rocks.visible && this.changed('stones', state.stones)) this.layStones(state.stones, plan);
    if (this.changed('soil', state.soil)) pot.setSoil(state.soil);
    if (this.changed('cut', state.cut)) pot.cut(state.cut);
    const stood = startOf(plan).climb === 0 && startOf(plan).sections * config.section_length * CAD_SCALE,
      small = stood ? stood + 3 : CUTTING;
    plant.grow(state.plant < 0.5 ? 0 : small + (garden.climb + 3 - small) * state.climb);
    this.ties.visible = state.ties > 0 && !stood;
    this.ties.geometry.setDrawRange(0, Math.floor(clamp(state.ties * 2) * 90) * 36);
    sure(this.tieBands, 'The upper tie').geometry.setDrawRange(0, Math.floor(clamp(state.ties * 2 - 1) * 90) * 36);
    this.rings.visible = id === 'rings';
    this.trial.visible = ['wick', 'glass'].includes(id);
    if (this.rings.visible) {
      const { height, turned } = drop(state.rings);
      this.turning.position.z = RING + height * 0.35;
      this.turning.rotation.z = turned * LOCK_TURN;
    }
    if (this.trial.visible) this.drawTrial(state);
    this.pour(state, missing);
  }
  layStones(share: number, { config, dimensions }: Plan) {
    const matrix = new THREE.Matrix4(),
      { axis } = this.garden,
      reach = (dimensions.anchor_d / 2) * CAD_SCALE - 1,
      around = (config.pole_d / 2) * CAD_SCALE + 1.6,
      wanted = Math.min(ROCKS, Math.ceil((reach / ROCK_GAP) ** 2 * 3.6));
    for (let i = 0; i < ROCKS; i++) {
      const turn = i * 2.39996,
        out = Math.sqrt((i + 0.5) / wanted) * reach,
        x = Math.sin(turn) * out,
        z = Math.cos(turn) * out,
        lies = i < wanted && Math.hypot(x, z - axis) > around,
        fallen = clamp((share - random(i) * 0.7) / 0.3),
        size = lies && fallen > 0 ? 1 + random(i + 200) * 0.5 : 0,
        flat = size * (0.6 + random(i + 260) * 0.25);
      matrix
        .makeRotationY(random(i + 320) * 6.283)
        .scale(new THREE.Vector3(size, flat, size * (0.75 + random(i + 380) * 0.25)))
        .setPosition(x, PLATE_TOP + flat * 0.9 + (1 - fallen * fallen) * 14, z);
      this.rocks.setMatrixAt(i, matrix);
    }
    this.rocks.instanceMatrix.needsUpdate = true;
  }
  stuffTo(mesh: THREE.Mesh<THREE.CylinderGeometry>, share: number, from: number) {
    const { height } = mesh.geometry.parameters;
    mesh.visible = share > 0.01;
    mesh.scale.y = Math.max(0.01, share);
    mesh.position.z = from + (height * share) / 2;
  }
  drawTrial({ thread, glass }: BuildState) {
    const { config } = sure(this.plan, 'The plan'),
      half = Math.floor(WICK_STEPS / 2),
      shown = Math.round(half * smooth(thread)),
      ring = WICK_SIDES * 6,
      filled = clamp(glass / 0.3),
      caught = 0.08 + clamp((glass - 0.4) / 0.6) * 1.5;
    this.tankWick.visible = thread > 0;
    this.tankWick.geometry.setDrawRange((half - shown) * ring, shown * 2 * ring);
    this.tankWater.visible = glass > 0;
    this.waterFace.visible = glass > 0;
    if (glass > 0 && this.changed('trial', filled)) {
      swap(this.tankWater, pool(config, filled));
      swap(this.waterFace, section(poolOutline(config, filled)));
    }
    this.caught.visible = glass > 0.4;
    if (this.caught.visible) {
      const radius = sure(this.glassRadius, 'The glass');
      swap(this.caught, new THREE.CylinderGeometry(radius, radius, caught, 40).translate(0, 0.72 + caught / 2, 0));
    }
  }
  pour(state: BuildState, missing: number) {
    const { garden } = this,
      { config } = sure(this.plan, 'The plan'),
      { axis, pot } = garden,
      part = (x: number) => (Number.isInteger(x) ? 0 : x % 1),
      soil = config.soil_height / 10,
      long = config.section_length / 10,
      inside = config.pole_d / 20 - 1.1,
      moss = part(state.moss),
      sections = Math.floor(state.moss);
    let what: Fall | null = null;
    if (moss)
      what = {
        kind: 'moss',
        share: moss,
        from: soil + (sections + 1) * long + 9,
        to: soil + (sections + moss) * long,
        near: 0,
        far: inside,
      };
    else if (part(state.filling))
      what = {
        kind: pebblesFit(config) ? 'pebbles' : 'moss',
        share: state.filling,
        from: soil + 11,
        to: soil * state.filling,
        near: 0,
        far: inside,
      };
    else if (part(state.soil))
      what = {
        kind: 'soil',
        share: state.soil,
        from: pot.height + 12,
        to: soil * state.soil,
        near: config.pole_d / 20 + 0.6,
        far: config.pole_d / 20 + Math.max(2, pot.radius(soil) * 0.75),
      };
    else if (part(state.glass) > 0.4)
      what = {
        kind: 'water',
        share: (state.glass - 0.4) * 2.2,
        from: GLASS - 2.4 + this.bench.position.y,
        to: 1.2 + this.bench.position.y,
        near: 0,
        far: 0,
      };
    this.crumbs.visible = Boolean(what);
    if (what) this.fall(what, axis);
    const fills =
      sure(this.steps[sure(this.at, 'The scene')], 'The step').id === 'water' && part(state.water)
        ? 'pole'
        : state.glass > 0 && state.glass < 0.3
          ? 'trial'
          : '';
    this.stream.visible = Boolean(fills);
    if (fills) {
      const tall = config.reservoir_height / 10 + ENGAGED,
        level = 2.3 + (tall - 3.5) * (fills === 'pole' ? state.water : state.glass / 0.3),
        base =
          fills === 'pole'
            ? soil + (config.section_count * config.section_length - missing) / 10 - ENGAGED
            : GLASS + this.bench.position.y,
        at = fills === 'pole' ? new THREE.Vector3(0, 0, axis) : this.bench.position;
      this.stream.position.set(at.x - config.pole_d / 20 + 1.3, base + level, at.z);
      this.stream.scale.y = tall - level + 7;
    }
  }
  fall({ kind, share, from, to, near, far }: Fall, axis: number) {
    const matrix = new THREE.Matrix4(),
      drops = kind === 'water',
      centre = drops ? this.bench.position : new THREE.Vector3(0, 0, axis);
    this.crumbs.material = this.stuff[kind];
    this.crumbs.count = drops ? 1 : CRUMBS;
    for (let i = 0; i < this.crumbs.count; i++) {
      const phase = random(i),
        fallen = (share * (drops ? 7 : 5) + phase) % 1,
        starts = share * 5 + phase >= 1 || drops || fallen > 0.02,
        ends = share < 0.86 || fallen < (1 - share) * 7,
        turn = random(i + 60) * Math.PI * 2,
        reach = near + (far - near) * Math.sqrt(random(i + 120)),
        size = starts && ends ? (drops ? 0.4 : 0.6 + phase * 0.9) : 0;
      matrix
        .makeRotationY(turn + share * 9)
        .scale(new THREE.Vector3(size, size * (drops ? 1.4 : 0.8), size))
        .setPosition(
          centre.x + Math.sin(turn) * reach,
          from + (to - from) * fallen * fallen,
          centre.z + Math.cos(turn) * reach,
        );
      this.crumbs.setMatrixAt(i, matrix);
    }
    this.crumbs.instanceMatrix.needsUpdate = true;
  }
  frame(narrow: boolean) {
    const { garden } = this,
      plan = sure(this.plan, 'The plan'),
      { config } = plan,
      { pot, axis } = garden,
      { id } = sure(this.steps[this.at ?? 0], 'The step'),
      soil = config.soil_height / 10,
      long = config.section_length / 10,
      small = config.pole_d / 20,
      tank = config.reservoir_height / 10,
      stood = startOf(plan).sections,
      first = soil + (stood + 1) * long,
      top = soil + config.section_count * long,
      wide = pot.radius(pot.height) * 2,
      look = (x: number, y: number, z: number, width: number, height: number, turn: number, tilt: number) => ({
        target: new THREE.Vector3(x, y, z),
        width,
        height,
        turn,
        tilt,
        corners: [],
      }),
      { x, z } = this.bench.position;
    const views: Record<StepId, () => View> = {
      rings: () => look(x, 3, z, small * 5, 11, 0.12, 0.42),
      foot: () => look(0, pot.height * 0.5, 0, wide * 1.35, pot.height * 2 + 4, -0.32, 0.5),
      tube: () => look(0, pot.height * 0.62, 0, wide * 1.35, pot.height * 2 + 6, -0.32, 0.3),
      stick: () => look(0, stickLength(config) / 20 + 2, 0, wide * 1.4, stickLength(config) / 10 + 14, -0.32, 0.16),
      stones: () => look(0, pot.height * 0.3, 0, wide * 1.2, pot.height * 1.6 + 4, -0.32, 0.62),
      filling: () => look(0, soil + 1, axis, small * 7, 22, -0.3, 0.78),
      soil: () => look(0, pot.height * 0.7, 0, wide * 1.4, pot.height * 2 + 9, -0.3, 0.42),
      section: () => look(0, first - long * 0.4, axis, small * 7, long * 2 + 8, -0.25, 0.16),
      moss: () => look(0, first - long * 0.35, axis, small * 7, long * 1.6 + 8, -0.3, 0.42),
      guide: () => look(0, first - long * 0.45, axis, small * 7, long * 1.5 + 8, -0.3, 0.3),
      again: () => look(0, top * 0.55, 0, wide * 1.3, top * 1.25 + 6, 0.2, 0.12),
      wick: () => look(x, GLASS + tank * 0.35, z, small * 4, tank * 1.7 + 3, 0.12, 0.26),
      glass: () => look(x, (GLASS + tank) / 2 + 0.6, z, small * 4, GLASS + tank + 4, 0.12, 0.16),
      tank: () => look(0, top + tank * 0.45, axis, small * 6, tank * 1.9 + 4, -0.25, 0.26),
      water: () => look(0, top + tank * 0.55, axis, small * 6, tank * 1.8 + 4, -0.25, 0.2),
      off: () => look(0, soil + stood * long + tank * 0.5, axis, small * 7, tank * 2.8 + 8, -0.25, 0.2),
      longer: () => look(0, stickLength(config) / 20 + 4, 0, wide * 1.3, stickLength(config) / 10 + 16, -0.3, 0.12),
      tie: () => look(0, soil + 5, axis + small, small * 7, 19, 0.5, 0.22),
      climb: () => garden.frame('plant', narrow),
    };
    return views[id]();
  }
}
