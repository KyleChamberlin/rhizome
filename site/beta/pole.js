// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { placeParts } from '../placement.js';
import { FILAMENTS, plastic, printAll } from './plastic.js';
import { Sketchbook } from './sketch.js';
import { moss } from './textures.js';

const LOCK_TURN = (35 * Math.PI) / 180;
export const CAD_SCALE = 0.1;

export class Pole {
  constructor() {
    this.group = new THREE.Group();
    this.group.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    this.group.scale.setScalar(CAD_SCALE);
    this.sketches = new Sketchbook();
    this.color = Object.values(FILAMENTS)[0];
    this.solid = plastic(this.color);
    this.clear = plastic('#cfeef2', { clear: true });
    const green = moss();
    this.mossy = new THREE.MeshStandardMaterial({ map: green, bumpMap: green, bumpScale: 5, roughness: 1 });
    this.water = new THREE.MeshPhysicalMaterial({
      color: '#4fc3dd',
      transparent: true,
      opacity: 0.72,
      roughness: 0.05,
      clearcoat: 1,
    });
    this.wooden = new THREE.MeshStandardMaterial({ color: '#c99a5b', roughness: 0.7 });
    this.nodes = [];
    this.exact = null;
  }
  paint(color) {
    this.color = color;
    this.solid.color.set(color);
  }
  material(id) {
    return id === 'reservoir' ? this.clear : this.solid;
  }
  use(exact) {
    this.exact = exact;
  }
  geometry(id, plan) {
    return this.exact?.get(id) ?? this.sketches.draw(id, plan);
  }
  build(plan) {
    this.plan = plan;
    this.group.clear();
    printAll(this.solid);
    this.extras = { moss: [], water: null, stick: null };
    const { config, dimensions } = plan,
      r = config.pole_d / 2;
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
        const filling = new THREE.Mesh(
          new THREE.CylinderGeometry(r - 4.6, r - 4.6, config.section_length - 32, 40),
          this.mossy,
        );
        filling.rotation.x = Math.PI / 2;
        filling.position.z = 22 + (config.section_length - 32) / 2;
        joint.add(filling);
        this.extras.moss.push(filling);
      }
      if (id === 'reservoir') {
        const from = 27,
          to = config.reservoir_height - 10;
        const pool = new THREE.Mesh(
          new THREE.CylinderGeometry(r - 3.7, r - 3.7, Math.max(1, to - from), 48),
          this.water,
        );
        pool.rotation.x = Math.PI / 2;
        pool.position.z = (from + to) / 2;
        joint.add(pool);
        this.extras.water = pool;
      }
      return { id, joint, home: joint.position.clone() };
    });
    if (config.reinforcement) {
      const tall = config.soil_height + config.section_count * config.section_length + 8,
        stick = new THREE.Mesh(new THREE.CylinderGeometry(config.rod_d / 2, config.rod_d / 2, tall, 24), this.wooden);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(dimensions.anchor_x, 0, 3 + tall / 2);
      stick.castShadow = true;
      this.group.add(stick);
      this.extras.stick = stick;
    }
  }
  lift(node, height, turned) {
    node.joint.position.z = node.home.z + height;
    node.joint.rotation.z = turned * LOCK_TURN;
  }
  hide() {
    for (const { joint } of this.nodes) joint.visible = false;
    for (const part of [...this.extras.moss, this.extras.water, this.extras.stick]) if (part) part.visible = false;
  }
}
