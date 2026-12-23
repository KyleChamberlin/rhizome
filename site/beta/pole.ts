// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { stickLength } from '../how-to.ts';
import { placeParts } from '../placement.ts';
import { FILAMENTS, plastic, printAll } from './plastic.ts';
import { Sketchbook } from './sketch.ts';
import { moss } from './textures.ts';
import { cord, pool } from './watering.ts';

export const LOCK_TURN = (35 * Math.PI) / 180;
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
    this.cotton = new THREE.MeshStandardMaterial({ color: '#b4501f', roughness: 0.9 });
    this.nodes = [];
    this.exact = null;
  }
  paint(color) {
    this.color = color;
    this.solid.color.set(color);
  }
  seeThrough(on) {
    this.hollow = on;
    this.solid.transparent = on;
    this.solid.opacity = on ? 0.32 : 1;
    this.solid.depthWrite = !on;
    this.solid.needsUpdate = true;
    this.hideStuffing();
  }
  hideStuffing() {
    const { moss, filling, cap } = this.extras ?? { moss: [] };
    for (const part of [...moss, filling, cap]) if (part) part.visible = !this.hollow;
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
  tidy() {
    if (!this.extras) return;
    const { moss, ...others } = this.extras;
    for (const mesh of [...moss, ...Object.values(others)]) mesh?.geometry.dispose();
  }
  build(plan) {
    this.plan = plan;
    this.tidy();
    this.group.clear();
    printAll(this.solid);
    this.extras = { moss: [], filling: null, cap: null, water: null, wick: null, stick: null };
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
        this.extras.water = new THREE.Mesh(pool(config, 1), this.water);
        this.extras.wick = new THREE.Mesh(cord(config, 'resting'), this.cotton);
        joint.add(this.extras.water, this.extras.wick);
      }
      return { id, joint, home: joint.position.clone() };
    });
    const stuffing = (from, to) => {
      const made = new THREE.Mesh(new THREE.CylinderGeometry(r - 8.4, r - 8.4, to - from, 40), this.mossy);
      made.rotation.x = Math.PI / 2;
      made.position.set(dimensions.anchor_x, 0, (from + to) / 2);
      made.userData.from = from;
      this.group.add(made);
      return made;
    };
    const shoulder = config.soil_height + config.section_count * config.section_length;
    this.extras.filling = stuffing(24, config.soil_height + 16);
    this.extras.cap = stuffing(shoulder + 2.6, shoulder + 17);
    if (config.reinforcement) {
      const tall = stickLength(config),
        stick = new THREE.Mesh(new THREE.CylinderGeometry(config.rod_d / 2, config.rod_d / 2, tall, 24), this.wooden);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(dimensions.anchor_x, 0, 3 + tall / 2);
      stick.castShadow = true;
      this.group.add(stick);
      this.extras.stick = stick;
    }
    this.hideStuffing();
  }
  lift(node, height, turned) {
    node.joint.position.z = node.home.z + height;
    node.joint.rotation.z = turned * LOCK_TURN;
  }
}
