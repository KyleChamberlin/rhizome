// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { pebblesFit } from '../growing.ts';
import { stickLength } from '../how-to.ts';
import type { PartId, Plan } from '../model.ts';
import { placeParts } from '../placement.ts';
import { FILAMENTS, type Plastic, plastic, printAll } from './plastic.ts';
import { Sketchbook } from './sketch.ts';
import { moss, pebbles } from './textures.ts';
import { cord, pool } from './watering.ts';

export const LOCK_TURN = (35 * Math.PI) / 180;
export const CAD_SCALE = 0.1;
const ENGAGED = 18;

type Filler = THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
type Stuffing = Filler & { userData: { from: number } };
export interface Extras {
  moss: Stuffing[];
  filling: Stuffing;
  cap: Stuffing;
  water: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  wick: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  stick: Filler | null;
}
export interface PoleNode {
  id: PartId;
  joint: THREE.Group;
  home: THREE.Vector3;
}

export class Pole {
  group = new THREE.Group();
  sketches = new Sketchbook();
  color: string = FILAMENTS.Fern;
  solid: Plastic;
  clear: Plastic;
  mossy: THREE.MeshStandardMaterial;
  pebbly: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  wooden: THREE.MeshStandardMaterial;
  cotton: THREE.MeshStandardMaterial;
  nodes: PoleNode[] = [];
  exact: Map<PartId, THREE.BufferGeometry> | null = null;
  extras: Extras | undefined;
  plan: Plan | undefined;
  hollow = false;
  constructor() {
    this.group.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    this.group.scale.setScalar(CAD_SCALE);
    this.solid = plastic(this.color);
    this.clear = plastic('#cfeef2', { clear: true });
    const green = moss();
    this.mossy = new THREE.MeshStandardMaterial({ map: green, bumpMap: green, bumpScale: 5, roughness: 1 });
    const round = pebbles();
    this.pebbly = new THREE.MeshStandardMaterial({ map: round, bumpMap: round, bumpScale: 4, roughness: 0.95 });
    this.water = new THREE.MeshPhysicalMaterial({
      color: '#4fc3dd',
      transparent: true,
      opacity: 0.72,
      roughness: 0.05,
      clearcoat: 1,
    });
    this.wooden = new THREE.MeshStandardMaterial({ color: '#c99a5b', roughness: 0.7 });
    this.cotton = new THREE.MeshStandardMaterial({ color: '#b4501f', roughness: 0.9 });
  }
  paint(color: string) {
    this.color = color;
    this.solid.color.set(color);
  }
  seeThrough(on: boolean) {
    this.hollow = on;
    this.solid.transparent = on;
    this.solid.opacity = on ? 0.32 : 1;
    this.solid.depthWrite = !on;
    this.solid.needsUpdate = true;
    this.hideStuffing();
  }
  hideStuffing() {
    if (!this.extras) return;
    const { moss, filling, cap } = this.extras;
    for (const part of [...moss, filling, cap]) part.visible = !this.hollow;
  }
  material(id: PartId) {
    return id === 'reservoir' ? this.clear : this.solid;
  }
  use(exact: Pole['exact']) {
    this.exact = exact;
  }
  geometry(id: PartId, plan: Plan) {
    return this.exact?.get(id) ?? this.sketches.draw(id, plan);
  }
  tidy() {
    if (!this.extras) return;
    const { moss, ...others } = this.extras;
    for (const mesh of [...moss, ...Object.values(others)]) mesh?.geometry.dispose();
  }
  build(plan: Plan) {
    this.plan = plan;
    this.tidy();
    this.group.clear();
    printAll(this.solid);
    const { config, dimensions } = plan,
      r = config.pole_d / 2,
      moss: Stuffing[] = [],
      stuffing = (reach: number, from: number, to: number): Stuffing => {
        const made = new THREE.Mesh(new THREE.CylinderGeometry(reach, reach, to - from, 40), this.mossy);
        made.rotation.x = Math.PI / 2;
        made.position.z = (from + to) / 2;
        return Object.assign(made, { userData: { from } });
      },
      water = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>(pool(config, 1), this.water),
      wick = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(cord(config, 'resting'), this.cotton);
    this.nodes = placeParts(plan, 0).map(({ id, x, z, flipped }) => {
      const joint = new THREE.Group(),
        mesh = new THREE.Mesh(this.geometry(id, plan), this.material(id));
      joint.position.set(x, 0, z);
      if (flipped) mesh.rotation.x = Math.PI;
      mesh.castShadow = id !== 'reservoir';
      mesh.receiveShadow = true;
      joint.add(mesh);
      this.group.add(joint);
      if (id === 'section') {
        const filling = stuffing(r - 4.6, 9 - config.section_length, -ENGAGED - 1);
        joint.add(filling);
        moss.push(filling);
      }
      if (id === 'reservoir') joint.add(water, wick);
      return { id, joint, home: joint.position.clone() };
    });
    const buried = (from: number, to: number) => {
      const made = stuffing(r - 8.4, from, to);
      made.position.x = dimensions.anchor_x;
      this.group.add(made);
      return made;
    };
    const shoulder = config.soil_height + config.section_count * config.section_length;
    const extras: Extras = {
      moss,
      filling: buried(7, config.soil_height - ENGAGED - 1),
      cap: buried(shoulder - ENGAGED - 1, shoulder - 3),
      water,
      wick,
      stick: null,
    };
    if (pebblesFit(config)) extras.filling.material = this.pebbly;
    if (config.reinforcement) {
      const tall = stickLength(config),
        stick = new THREE.Mesh(new THREE.CylinderGeometry(config.rod_d / 2, config.rod_d / 2, tall, 24), this.wooden);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(dimensions.anchor_x, 0, 3 + tall / 2);
      stick.castShadow = true;
      this.group.add(stick);
      extras.stick = stick;
    }
    this.extras = extras;
    this.hideStuffing();
  }
  lift(node: PoleNode, height: number, turned: number) {
    node.joint.position.z = node.home.z + height;
    node.joint.rotation.z = turned * LOCK_TURN;
  }
}
