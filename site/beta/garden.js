// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { Plant } from './plant.js';
import { Pole } from './pole.js';
import { Pot } from './pot.js';

const spring = (stiff, damp) => ({ value: 0, speed: 0, stiff, damp });
const settle = (state, step) => {
  const small = Math.min(step, 0.03);
  state.speed += (-state.value * state.stiff - state.speed * state.damp) * small;
  state.value += state.speed * small;
};

export class Garden {
  constructor(stage) {
    this.stage = stage;
    this.pot = new Pot();
    this.pole = new Pole();
    this.plant = new Plant();
    this.group = new THREE.Group();
    this.group.add(this.pot.group, this.pole.group, this.plant.group);
    this.potWobble = spring(240, 9);
    this.poleWobble = spring(200, 8);
    this.assembling = 0;
  }
  show(shape, plan) {
    const { config, dimensions } = plan;
    this.shape = shape;
    this.plan = plan;
    this.axis = -dimensions.anchor_x / 10;
    const potKey = [config.pot_bottom_d, shape.opening, config.soil_height, dimensions.anchor_x, config.pole_d].join();
    if (potKey !== this.potKey) {
      this.potKey = potKey;
      this.pot.set({
        floor: config.pot_bottom_d / 10,
        opening: shape.opening / 10,
        soil: config.soil_height / 10,
        axis: this.axis,
        pole: config.pole_d / 20,
      });
    }
    this.pole.build(plan);
    this.plant.place({ axis: this.axis, pole: config.pole_d / 20, soil: config.soil_height / 10 });
    this.plant.grow(this.climb + 3);
  }
  get climb() {
    const { config } = this.plan;
    return (config.section_count * config.section_length) / 10;
  }
  get tall() {
    return this.plan.dimensions.total_h / 10;
  }
  nudge(knob, amount) {
    const push = Math.max(-1.1, Math.min(1.1, amount * 0.12));
    if (['floor', 'opening', 'soil'].includes(knob)) this.potWobble.speed += push * 0.5;
    else this.poleWobble.speed += push * 0.4;
    this.plant.rustle(Math.abs(push) * 0.5);
  }
  frame(step, narrow) {
    const { pot, tall } = this,
      wide = pot.radius(pot.height) * 2;
    if (step === 'pot')
      return {
        target: new THREE.Vector3(0, pot.height * 0.56, 0),
        width: wide * (narrow ? 2.15 : 1.5),
        height: pot.height * 2 + 6,
        turn: -0.32,
        tilt: 0.24,
      };
    return {
      target: new THREE.Vector3(0, tall * 0.5, 0),
      width: Math.max(wide * 1.25, 30, this.plant.span * 0.92),
      height: tall * 1.16 + 3,
      turn: step === 'plant' ? -0.12 : 0.3,
      tilt: 0.1,
    };
  }
  openPot(open) {
    const from = this.pot.open;
    if (from !== open) this.stage.play(900, (t) => this.pot.cut(from + (open - from) * t));
  }
  update(time, step) {
    if (!this.stage.still) {
      settle(this.potWobble, step);
      settle(this.poleWobble, step);
    }
    this.pot.group.scale.y = 1 + this.potWobble.value;
    const w = this.poleWobble.value;
    this.pole.group.scale.set(0.1 * (1 - w * 0.5), 0.1 * (1 - w * 0.5), 0.1 * (1 + w));
    this.plant.update(time, step, this.stage.still);
  }
  stopAssembly() {
    this.assembling++;
    if (this.pot.size && this.pot.soilShare < 1) this.pot.setSoil(1);
  }
  async assemble(exact, sound, standing = 0) {
    const run = ++this.assembling,
      { stage, pole, pot, plant } = this,
      current = () => run === this.assembling;
    pole.use(exact);
    pole.build(this.plan);
    pole.hide();
    if (standing) plant.grow((standing * this.plan.config.section_length) / 10 + 3);
    else {
      plant.grow(0);
      pot.setSoil(0);
      pot.cut(1);
    }
    const show = (part) => {
      if (part) part.visible = true;
    };
    let sections = 0,
      guides = 0;
    const alreadyThere = (id) => {
      if (id === 'section') return sections < standing;
      if (id === 'rod_guide') return guides++ < standing;
      return standing && ['anchor', 'base'].includes(id);
    };
    if (standing) show(pole.extras.stick);
    await stage.play(700, () => {});
    for (const node of pole.nodes) {
      if (!current()) return;
      if (alreadyThere(node.id)) {
        node.joint.visible = true;
        if (node.id === 'section') show(pole.extras.moss[sections++]);
        continue;
      }
      const twists = ['base', 'section', 'reservoir'].includes(node.id);
      node.joint.visible = true;
      await stage.play(
        node.id === 'rod_guide' ? 260 : 420,
        (t) => current() && pole.lift(node, (1 - t) * 260, twists ? 1 : 0),
        { ease: (t) => 1 - (1 - t) ** 3 },
      );
      if (twists) await stage.play(300, (t) => current() && pole.lift(node, 0, 1 - t));
      if (!current()) return;
      stage.shake = 0.35;
      sound.snap();
      if (node.id === 'base') {
        await stage.play(900, (t) => current() && pot.setSoil(Math.max(0.02, t)));
        show(pole.extras.stick);
      }
      if (node.id === 'section') show(pole.extras.moss[sections++]);
      if (node.id === 'reservoir') show(pole.extras.water);
    }
    if (!current()) return;
    this.openPot(0);
    plant.grow(this.climb + 3);
    plant.rustle(1);
    await stage.play(1200, () => {});
  }
}
