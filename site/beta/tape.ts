// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { color } from './identity.ts';
import { measuringTape } from './textures.ts';

const SHORT = 100;
const LONG = 500;

export interface Span {
  from: THREE.Vector3;
  to: THREE.Vector3;
}

export class Tape {
  group = new THREE.Group();
  short = measuringTape(SHORT, 1);
  long = measuringTape(LONG, 5);
  strip: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  box: THREE.Mesh<RoundedBoxGeometry, THREE.MeshStandardMaterial>;
  length = 0;
  speed = 0;
  constructor() {
    const flat = { depthTest: false, depthWrite: false, transparent: true };
    this.strip = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0),
      new THREE.MeshBasicMaterial({ map: this.short, side: THREE.DoubleSide, toneMapped: false, ...flat }),
    );
    this.box = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 2.9, 1.5, 4, 0.5),
      new THREE.MeshStandardMaterial({ color: color('clay-toy'), roughness: 0.35, depthTest: true, transparent: true }),
    );
    this.strip.renderOrder = 20;
    this.box.renderOrder = 21;
    this.group.add(this.strip, this.box);
  }
  measure({ from, to }: Span, toCamera: THREE.Vector3, step: number, still: boolean) {
    const along = to.clone().sub(from),
      goal = along.length();
    along.normalize();
    if (still) this.length = goal;
    else {
      this.speed += ((goal - this.length) * 260 - this.speed * 20) * Math.min(step, 0.03);
      this.length = Math.max(0.01, this.length + this.speed * Math.min(step, 0.03));
    }
    const across = toCamera.clone().cross(along).normalize(),
      wide = Math.min(2, Math.max(1.1, goal * 0.06));
    this.group.matrix.makeBasis(along, across, along.clone().cross(across)).setPosition(from);
    this.group.matrixAutoUpdate = false;
    this.group.matrixWorldNeedsUpdate = true;
    this.strip.scale.set(this.length, wide, 1);
    const longer = goal > SHORT,
      map = longer ? this.long : this.short;
    map.repeat.x = this.length / (longer ? LONG : SHORT);
    this.strip.material.map = map;
    this.box.scale.setScalar(wide / 1.6);
    this.box.position.x = -1.2 * (wide / 1.6);
  }
  restart() {
    this.length = 0;
    this.speed = 0;
  }
}
