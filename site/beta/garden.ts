// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import type { Plan } from '../model.ts';
import { sure } from '../typed.ts';
import { Plant } from './plant.ts';
import { Pole } from './pole.ts';
import { Pot } from './pot.ts';
import type { Shown } from './saved.ts';
import type { KnobName, Shape } from './shape.ts';
import type { Stage, View } from './stage.ts';

const spring = (stiff: number, damp: number) => ({ value: 0, speed: 0, stiff, damp });
const settle = (state: ReturnType<typeof spring>, step: number) => {
  const small = Math.min(step, 0.03);
  state.speed += (-state.value * state.stiff - state.speed * state.damp) * small;
  state.value += state.speed * small;
};

const ROOM_FOR_LABELS = 64;

export class Garden {
  stage: Stage;
  pot = new Pot();
  pole = new Pole();
  plant: Plant;
  group = new THREE.Group();
  potWobble = spring(240, 9);
  poleWobble = spring(200, 8);
  shape: Shape | undefined;
  plan: Plan | undefined;
  potKey: string | undefined;
  axis = 0;
  opening = 0;
  constructor(stage: Stage) {
    this.stage = stage;
    this.plant = new Plant({ smooth: !stage.card.software });
    this.group.add(this.pot.group, this.pole.group, this.plant.group);
  }
  show(shape: Shape, plan: Plan) {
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
    const { config } = sure(this.plan, 'The plan');
    return (config.section_count * config.section_length) / 10;
  }
  get tall() {
    return sure(this.plan, 'The plan').dimensions.total_h / 10;
  }
  nudge(knob: KnobName, amount: number) {
    const push = Math.max(-1.1, Math.min(1.1, amount * 0.12));
    if (['floor', 'opening', 'soil'].includes(knob)) this.potWobble.speed += push * 0.5;
    else this.poleWobble.speed += push * 0.4;
    this.plant.rustle(Math.abs(push) * 0.5);
  }
  frame(step: string, narrow: boolean): View {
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
    if (step === 'pattern') {
      const { config } = sure(this.plan, 'The plan'),
        low = config.soil_height / 10,
        section = Math.min(config.section_length / 10, this.climb);
      return {
        target: new THREE.Vector3(0, low + section * 0.5, this.axis),
        width: (config.pole_d / 10) * 2.4,
        height: section * 1.25,
        turn: config.closed_back_deg ? 0.25 + 1.8 * (1 - config.closed_back_deg / 360) : 0.3,
        tilt: 0.1,
      };
    }
    const bare = !pot.shown.pot && !pot.shown.soil,
      labels = narrow && step === 'pole' ? ROOM_FOR_LABELS : 24,
      foot = sure(this.plan, 'The plan').dimensions.anchor_d / 10;
    return {
      target: new THREE.Vector3(0, tall * 0.5, 0),
      width: Math.max(bare ? foot * 1.15 : wide * 1.25, labels, this.plant.away ? 0 : this.plant.span * 0.92),
      height: tall * 1.16 + 3,
      turn: ['plant', 'design'].includes(step) ? -0.12 : 0.3,
      tilt: 0.1,
    };
  }
  reveal({ plant, pot, soil }: Shown) {
    this.plant.away = !plant;
    this.pot.shown = { pot, soil };
    this.pot.dress();
  }
  settle() {
    this.group.position.y = this.pot.shown.pot ? 0 : this.stage.ground({ x: 0, z: 0 });
  }
  holdPot() {
    this.opening += 1;
    return this.opening;
  }
  openPot(open: number) {
    const from = this.pot.open;
    const run = this.holdPot();
    if (from !== open) this.stage.play(900, (t) => run === this.opening && this.pot.cut(from + (open - from) * t));
  }
  update(time: number, step: number) {
    if (!this.stage.still) {
      settle(this.potWobble, step);
      settle(this.poleWobble, step);
    }
    this.settle();
    const { contact, sun } = this.stage;
    contact.visible = !sun.castShadow && this.pot.shown.pot && this.group.visible;
    contact.scale.setScalar(this.pot.radius(this.pot.height) * 1.9);
    this.pot.group.scale.y = 1 + this.potWobble.value;
    this.pot.snowed(this.stage.mood.snow);
    const w = this.poleWobble.value;
    this.pole.group.scale.set(0.1 * (1 - w * 0.5), 0.1 * (1 - w * 0.5), 0.1 * (1 + w));
    this.plant.update(time, step, this.stage.still);
  }
}
