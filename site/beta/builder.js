// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { howTo, stickLength } from '../how-to.js';
import { ACTS, startOf } from './acts.js';
import { color } from './identity.js';
import { CAD_SCALE, LOCK_TURN } from './pole.js';
import { tankOutline } from './sketch.js';
import { cord, pool, poolOutline, WICK_SIDES, WICK_STEPS } from './watering.js';

const DROP_MM = 150;
const LANDS = 0.62;
const GLASS = 9;
const CUTTING = 9;
const CRUMBS = 46;
const TURNING = ['rings', 'tube', 'sections', 'tank'];
const LAYING = ['foot', 'stick', 'guides', 'lid'];

const clamp = (x) => Math.min(1, Math.max(0, x));
const random = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
const smooth = (t) => t * t * (3 - 2 * t);
const drop = (share) => ({
  height: DROP_MM * (1 - smooth(clamp(share / LANDS))),
  turned: 1 - smooth(clamp((share - LANDS) / (1 - LANDS))),
});
const upright = () => {
  const group = new THREE.Group();
  group.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  group.scale.setScalar(CAD_SCALE);
  return group;
};
const section = (outline) =>
  new THREE.ShapeGeometry(
    [1, -1].map(
      (side) => new THREE.Shape(outline.map(([r, z]) => new THREE.Vector2(side * r * CAD_SCALE, z * CAD_SCALE))),
    ),
  );
const swap = (mesh, geometry) => {
  mesh.geometry.dispose();
  mesh.geometry = geometry;
};

export class Builder {
  constructor(garden, sound) {
    this.garden = garden;
    this.stage = garden.stage;
    this.sound = sound;
    this.run = 0;
    const { pole, pot } = garden,
      mesh = (material, shadow = true) => {
        const made = new THREE.Mesh(new THREE.BufferGeometry(), material);
        made.castShadow = shadow;
        made.receiveShadow = true;
        return made;
      };
    this.group = new THREE.Group();
    this.bench = new THREE.Group();
    this.rings = upright();
    this.lower = mesh(pole.solid);
    this.upper = mesh(pole.solid);
    this.lowerMark = mesh(new THREE.MeshStandardMaterial({ color: color('ink') }), false);
    this.longMark = mesh(this.lowerMark.material, false);
    this.shortMark = mesh(this.lowerMark.material, false);
    this.turning = new THREE.Group();
    this.turning.add(this.upper, this.longMark, this.shortMark);
    this.rings.add(this.lower, this.lowerMark, this.turning);
    this.trial = new THREE.Group();
    this.tank = upright();
    this.tank.position.y = GLASS;
    this.cut = new THREE.Plane(new THREE.Vector3(0, 0, -1));
    const halved = (options) =>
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
    this.stuff = { moss: pole.mossy, soil: pot.earthInside, water: pole.water };
    this.group.add(this.bench, this.ties, this.stream, this.crumbs);
    this.group.visible = false;
  }
  open(plan) {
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
    const { garden, plan } = this,
      { config } = plan,
      { pole, pot, plant } = garden,
      r = config.pole_d / 2,
      small = r * CAD_SCALE,
      side = Math.max(pot.radius(pot.height), pot.radius(0) + 3) + small + 9;
    this.bench.position.set(side, 0, 5);
    this.settle();
    this.lower.geometry = pole.geometry('test_male', plan);
    this.upper.geometry = pole.geometry('test_female', plan);
    this.cut.constant = this.bench.position.z;
    this.tankBody.geometry = pole.geometry('reservoir', plan);
    swap(this.tankFace, section(tankOutline(config)));
    this.turning.position.z = 3;
    const mark = (into, tall, degrees, from) => {
      const turn = THREE.MathUtils.degToRad(degrees);
      swap(into, new THREE.BoxGeometry(0.8, 1.8, tall));
      into.position.set(Math.cos(turn) * r, Math.sin(turn) * r, from + tall / 2);
      into.rotation.z = turn;
    };
    mark(this.lowerMark, 2.6, 180, 0.4);
    mark(this.longMark, 6, 180, 0);
    mark(this.shortMark, 3, 145, 0);
    swap(this.tankWick, cord(config, 'hanging'));
    const wide = small - 0.62;
    swap(
      this.glass,
      new THREE.LatheGeometry(
        [
          [0, 0.02],
          [wide * 0.8, 0.02],
          [wide, GLASS],
          [wide - 0.18, GLASS],
          [wide * 0.8 - 0.2, 0.7],
          [0, 0.7],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        48,
      ),
    );
    this.glassRadius = wide * 0.8 - 0.24;
    swap(this.stream, new THREE.CylinderGeometry(0.22, 0.16, 1, 12).translate(0, 0.5, 0));
    const soil = config.soil_height * CAD_SCALE,
      middle = new THREE.Vector3(0, 0, garden.axis),
      bands = [3, 6.4].map((high) => {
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
      });
    swap(this.ties, new THREE.TubeGeometry(bands[0], 90, 0.13, 6, true));
    this.tieBands ??= new THREE.Mesh(new THREE.BufferGeometry(), this.ties.material);
    this.ties.add(this.tieBands);
    swap(this.tieBands, new THREE.TubeGeometry(bands[1], 90, 0.13, 6, true));
  }
  async play(at) {
    const run = ++this.run,
      { stage, plan } = this,
      state = startOf(plan);
    for (const { id } of this.steps.slice(0, at)) this.finish(state, id);
    this.at = at;
    this.last = {};
    this.draw(state);
    await stage.play(650, () => {});
    for (const { time, to } of ACTS[this.steps[at].id](state, plan.config)) {
      if (run !== this.run) return;
      const from = { ...state };
      await stage.play(
        time,
        (t) => {
          if (run !== this.run) return;
          for (const [key, end] of Object.entries(to)) state[key] = from[key] + (end - from[key]) * t;
          this.draw(state);
        },
        { ease: (t) => t },
      );
      if (run !== this.run) return;
      this.hear(from, to);
    }
  }
  finish(state, id) {
    for (const { to } of ACTS[id](state, this.plan.config)) Object.assign(state, to);
  }
  hear(from, to) {
    const grew = (keys) => keys.some((key) => to[key] > from[key]);
    if (grew(TURNING)) {
      this.stage.shake = 0.35;
      this.sound.snap();
    } else if (grew(LAYING)) this.sound.tick();
  }
  changed(name, value) {
    if (this.last[name] === value) return false;
    this.last[name] = value;
    return true;
  }
  draw(state) {
    const { garden, plan } = this,
      { config } = plan,
      { pole, pot, plant } = garden,
      { extras } = pole,
      count = { section: 0, rod_guide: 0 },
      missing = (config.section_count - Math.ceil(state.sections)) * config.section_length,
      { id } = this.steps[this.at];
    const share = {
      anchor: () => state.foot,
      base: () => state.tube,
      section: () => clamp(state.sections - count.section++),
      rod_guide: () => clamp(state.guides - count.rod_guide++),
      reservoir: () => state.tank,
      lid: () => state.lid,
    };
    for (const node of pole.nodes) {
      const done = share[node.id](),
        { height, turned } = drop(done),
        sinks = ['reservoir', 'lid'].includes(node.id) ? missing : 0;
      node.joint.visible = done > 0;
      pole.lift(node, height - sinks, ['base', 'section', 'reservoir'].includes(node.id) ? turned : 0);
    }
    for (const [i, filling] of extras.moss.entries()) this.stuffTo(filling, clamp(state.moss - i), 22);
    this.stuffTo(extras.filling, state.filling, 24);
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
    if (this.changed('soil', state.soil)) pot.setSoil(state.soil);
    if (this.changed('cut', state.cut)) pot.cut(state.cut);
    const stood = startOf(plan).climb === 0 && startOf(plan).sections * config.section_length * CAD_SCALE,
      small = stood ? stood + 3 : CUTTING;
    plant.grow(state.plant < 0.5 ? 0 : small + (garden.climb + 3 - small) * state.climb);
    this.ties.visible = state.ties > 0 && !stood;
    this.ties.geometry.setDrawRange(0, Math.floor(clamp(state.ties * 2) * 90) * 36);
    this.tieBands.geometry.setDrawRange(0, Math.floor(clamp(state.ties * 2 - 1) * 90) * 36);
    this.rings.visible = id === 'rings';
    this.trial.visible = ['wick', 'glass'].includes(id);
    if (this.rings.visible) {
      const { height, turned } = drop(state.rings);
      this.turning.position.z = 3 + height * 0.35;
      this.turning.rotation.z = turned * LOCK_TURN;
    }
    if (this.trial.visible) this.drawTrial(state);
    this.pour(state, missing);
  }
  stuffTo(mesh, share, from) {
    const { height } = mesh.geometry.parameters;
    mesh.visible = share > 0.01;
    mesh.scale.y = Math.max(0.01, share);
    mesh.position.z = from + (height * share) / 2;
  }
  drawTrial({ thread, glass }) {
    const { config } = this.plan,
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
    if (this.caught.visible)
      swap(
        this.caught,
        new THREE.CylinderGeometry(this.glassRadius, this.glassRadius, caught, 40).translate(0, 0.72 + caught / 2, 0),
      );
  }
  pour(state, missing) {
    const { garden, plan } = this,
      { config } = plan,
      { axis, pot } = garden,
      part = (x) => (Number.isInteger(x) ? 0 : x % 1),
      soil = config.soil_height / 10,
      long = config.section_length / 10,
      inside = config.pole_d / 20 - 1.1,
      moss = part(state.moss),
      sections = Math.floor(state.moss);
    let what = null;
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
      what = { kind: 'moss', share: state.filling, from: soil + 11, to: soil * state.filling, near: 0, far: inside };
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
      this.steps[this.at].id === 'water' && part(state.water)
        ? 'pole'
        : state.glass > 0 && state.glass < 0.3
          ? 'trial'
          : '';
    this.stream.visible = Boolean(fills);
    if (fills) {
      const tall = config.reservoir_height / 10,
        level = 2.7 + (tall - 3.9) * (fills === 'pole' ? state.water : state.glass / 0.3),
        base =
          fills === 'pole'
            ? soil + (config.section_count * config.section_length - missing) / 10
            : GLASS + this.bench.position.y,
        at = fills === 'pole' ? new THREE.Vector3(0, 0, axis) : this.bench.position;
      this.stream.position.set(at.x - config.pole_d / 20 + 1.3, base + level, at.z);
      this.stream.scale.y = tall - level + 7;
    }
  }
  fall({ kind, share, from, to, near, far }, axis) {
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
  frame(narrow) {
    const { garden, plan } = this,
      { config } = plan,
      { pot, axis } = garden,
      { id } = this.steps[this.at ?? 0],
      soil = config.soil_height / 10,
      long = config.section_length / 10,
      small = config.pole_d / 20,
      tank = config.reservoir_height / 10,
      stood = startOf(plan).sections,
      first = soil + (stood + 1) * long,
      top = soil + config.section_count * long,
      wide = pot.radius(pot.height) * 2,
      look = (x, y, z, width, height, turn, tilt) => ({
        target: new THREE.Vector3(x, y, z),
        width,
        height,
        turn,
        tilt,
        corners: [],
      }),
      { x, z } = this.bench.position;
    const views = {
      rings: () => look(x, 3, z, small * 5, 11, 0.12, 0.42),
      foot: () => look(0, pot.height * 0.5, 0, wide * 1.35, pot.height * 2 + 4, -0.32, 0.5),
      tube: () => look(0, pot.height * 0.62, 0, wide * 1.35, pot.height * 2 + 6, -0.32, 0.3),
      stick: () => look(0, stickLength(config) / 20 + 2, 0, wide * 1.4, stickLength(config) / 10 + 14, -0.32, 0.16),
      filling: () => look(0, soil + 1, axis, small * 7, 22, -0.3, 0.78),
      soil: () => look(0, pot.height * 0.7, 0, wide * 1.4, pot.height * 2 + 9, -0.3, 0.42),
      section: () => look(0, first - long * 0.4, axis, small * 7, long * 2 + 8, -0.25, 0.16),
      moss: () => look(0, first - long * 0.35, axis, small * 7, long * 1.6 + 8, -0.3, 0.42),
      guide: () => look(0, first, axis, small * 6, 19, -0.3, 0.72),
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
