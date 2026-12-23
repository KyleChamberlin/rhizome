// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { sure } from '../typed.ts';
import { color } from './identity.ts';
import { paperLeaf } from './leaves.ts';
import type { Stage } from './stage.ts';

const COUNT = 90;
const COLORS = ['tape', 'clay-toy', 'leaf', 'sky', 'field', 'sprout'];

export class Confetti {
  mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2.4, 3),
      new THREE.MeshBasicMaterial({ map: paperLeaf(), alphaTest: 0.5, side: THREE.DoubleSide }),
      COUNT,
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    const colors = COLORS.map(color);
    for (let i = 0; i < COUNT; i++)
      this.mesh.setColorAt(i, new THREE.Color(sure(colors[i % COLORS.length], 'A colour')));
  }
  throw(stage: Stage, from: THREE.Vector3) {
    if (stage.still) return;
    const flights = Array.from({ length: COUNT }, () => ({
      speed: new THREE.Vector3((Math.random() - 0.5) * 52, 26 + Math.random() * 40, (Math.random() - 0.3) * 40),
      spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
      size: 0.5 + Math.random() * 0.7,
    }));
    const at = new THREE.Vector3(),
      turn = new THREE.Quaternion(),
      euler = new THREE.Euler(),
      scale = new THREE.Vector3(),
      matrix = new THREE.Matrix4();
    this.mesh.visible = true;
    stage
      .play(
        4200,
        (t) => {
          const seconds = t * 4.2,
            drag = (1 - Math.exp(-seconds * 1.5)) / 1.5;
          for (const [i, { speed, spin, size }] of flights.entries()) {
            at.copy(from).addScaledVector(speed, drag);
            at.y -= seconds * seconds * 3.4;
            at.x += Math.sin(seconds * 3 + i) * 1.4;
            turn.setFromEuler(euler.set(spin.x * seconds, spin.y * seconds, spin.z * seconds));
            matrix.compose(at, turn, scale.setScalar(size * Math.min(1, (1 - t) * 4)));
            this.mesh.setMatrixAt(i, matrix);
          }
          this.mesh.instanceMatrix.needsUpdate = true;
        },
        { ease: (t) => t },
      )
      .then(() => {
        this.mesh.visible = false;
      });
  }
}
