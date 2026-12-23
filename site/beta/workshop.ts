// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import type { Part, PartId, Plan } from '../model.ts';
import type { Bytes } from '../stl.ts';
import { sure } from '../typed.ts';
import { printerCorners } from './framing.ts';
import { color } from './identity.ts';
import { plastic, printAll, printTo } from './plastic.ts';
import { CAD_SCALE } from './pole.ts';
import type { Sketchbook } from './sketch.ts';
import type { Stage } from './stage.ts';
import { plateGrid } from './textures.ts';

const GAP = 2.6;
const SHELF_BACK = -7;

export class Workshop {
  stage: Stage;
  sketches: Sketchbook;
  group = new THREE.Group();
  items = new THREE.Group();
  ghosts = new Map<PartId, THREE.Group>();
  shelved = new Set<THREE.Group>();
  plate: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
  steel = new THREE.MeshStandardMaterial({ color: '#d5dbe0', roughness: 0.3, metalness: 0.8 });
  ghost = new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.3, depthWrite: false });
  red: THREE.MeshStandardMaterial;
  nozzle = new THREE.Group();
  eyes: THREE.Group[];
  light = new THREE.PointLight('#ff9a3d', 0, 40, 1.6);
  rail: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
  posts: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>[];
  beam: THREE.Mesh<RoundedBoxGeometry, THREE.MeshStandardMaterial>;
  foot: THREE.Mesh<RoundedBoxGeometry, THREE.MeshStandardMaterial>;
  loader = new STLLoader();
  exact = new Map<PartId, THREE.BufferGeometry>();
  waiting: PartId[] = [];
  spot = new THREE.Vector3(0, 6, 0);
  shelf = new Map<PartId, THREE.Vector3>();
  plan: Plan | undefined;
  color: string | undefined;
  bed: { x: number; y: number; z: number } | undefined;
  back = 0;
  reach = 0;
  busy = false;
  run = 0;
  printing: Promise<void> | null = null;
  onDone?: (id: PartId) => void;
  constructor(stage: Stage, sketches: Sketchbook) {
    this.stage = stage;
    this.sketches = sketches;
    this.group.visible = false;
    this.plate = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.5, 1),
      new THREE.MeshStandardMaterial({ map: plateGrid(), roughness: 0.55, metalness: 0.35 }),
    );
    this.plate.position.y = -0.25;
    this.plate.receiveShadow = true;
    this.red = new THREE.MeshStandardMaterial({ color: color('clay-toy'), roughness: 0.45 });
    const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 1.3, 24).rotateX(Math.PI).translate(0, 0.65, 0),
        new THREE.MeshStandardMaterial({ color: '#d8a24a', roughness: 0.25, metalness: 0.9 }),
      ),
      block = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 2.4, 2.4).translate(0, 2.5, 0),
        new THREE.MeshStandardMaterial({ color: color('clay-toy'), roughness: 0.4 }),
      ),
      hot = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.2, 0.5) }),
      );
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }),
      black = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.2 });
    this.eyes = [-0.72, 0.72].map((x) => {
      const eye = new THREE.Group(),
        pupil = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 14), black);
      pupil.position.z = 0.48;
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 18), white), pupil);
      eye.position.set(x, 3.3, 1.25);
      return eye;
    });
    this.nozzle.add(tip, block, hot, this.light, ...this.eyes);
    this.rail = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 16).rotateZ(Math.PI / 2), this.steel);
    this.posts = [-1, 1].map(
      () => new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 16).translate(0, 0.5, 0), this.steel),
    );
    this.beam = new THREE.Mesh(new RoundedBoxGeometry(1, 1.8, 2.4, 3, 0.5), this.red);
    this.foot = new THREE.Mesh(new RoundedBoxGeometry(1, 1.1, 1, 3, 0.4), this.red);
    this.foot.position.y = -0.95;
    this.beam.castShadow = true;
    this.foot.castShadow = true;
    this.foot.receiveShadow = true;
    this.group.add(this.plate, this.items, this.nozzle, this.rail, this.beam, this.foot, ...this.posts);
  }
  prepare(plan: Plan, color: string, narrow: boolean) {
    this.clear();
    this.plan = plan;
    this.color = color;
    const { bed_x, bed_y, bed_z } = plan.config;
    const bed = { x: bed_x / 10, y: bed_y / 10, z: Math.min(26, bed_z / 10) };
    this.bed = bed;
    this.plate.scale.set(bed.x, 1, bed.y);
    this.posts.forEach((post, i) => {
      post.position.set((i ? 1 : -1) * (bed.x / 2 + 1.6), -1.4, 0);
      post.scale.y = bed.z + 7;
    });
    this.rail.scale.x = bed.x + 3.2;
    this.beam.scale.x = bed.x + 6;
    this.beam.position.y = bed.z + 5.6;
    this.foot.scale.set(bed.x + 6, 1, bed.y + 1.4);
    const widest = narrow ? 34 : 200,
      rows: Part[][] = [];
    let last: Part[] = [],
      filled = 0;
    rows.push(last);
    for (const part of [...plan.parts].sort((a, b) => a.size[2] - b.size[2])) {
      const wide = part.size[0] / 10;
      if (filled && filled + wide > widest) {
        last = [];
        rows.push(last);
        filled = 0;
      }
      last.push(part);
      filled += wide + GAP;
    }
    this.shelf = new Map();
    let back = -this.bed.y / 2 + SHELF_BACK,
      reach = this.bed.x / 2 + 3;
    for (const row of rows) {
      const wide = row.reduce((sum, { size }) => sum + size[0] / 10 + GAP, -GAP),
        deep = Math.max(0, ...row.map(({ size }) => size[1] / 10));
      let x = -wide / 2;
      reach = Math.max(reach, wide / 2);
      for (const { id, size } of row) {
        this.shelf.set(id, new THREE.Vector3(x + size[0] / 20, 0, back - deep / 2));
        x += size[0] / 10 + GAP;
      }
      back -= deep + GAP;
    }
    this.back = back;
    this.reach = reach;
    for (const part of plan.parts) {
      const shape = part.id.startsWith('test_')
        ? new THREE.CylinderGeometry(part.size[0] / 2, part.size[0] / 2, part.size[2], 40, 1, true)
            .rotateX(Math.PI / 2)
            .translate(0, 0, part.size[2] / 2)
        : this.sketches.draw(part.id, plan);
      const ghost = this.stand(shape, this.ghost);
      ghost.position.copy(sure(this.shelf.get(part.id), 'The shelf spot'));
      this.ghosts.set(part.id, ghost);
      this.shelved.add(ghost);
      this.items.add(ghost);
    }
    this.park();
  }
  frame() {
    const bed = sure(this.bed, 'The bed'),
      wide = this.reach * 2 + 4,
      tall = bed.z + 10;
    return {
      target: new THREE.Vector3(0, bed.z * 0.3, this.back * 0.42),
      width: wide,
      height: tall * 1.35,
      turn: -0.22,
      tilt: 0.36,
      corners: printerCorners(bed),
    };
  }
  stand(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const holder = new THREE.Group(),
      mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(CAD_SCALE);
    mesh.castShadow = material !== this.ghost;
    mesh.receiveShadow = material !== this.ghost;
    holder.add(mesh);
    return holder;
  }
  settle() {
    for (const place of this.shelf.values()) place.y = this.stage.ground(place);
    for (const { position } of this.shelved) position.y = this.stage.ground(position);
  }
  park() {
    this.busy = false;
    this.light.intensity = 0;
    const { x, z } = sure(this.bed, 'The bed');
    this.nozzleTo(-x / 2 + 3, z, 0);
  }
  nozzleTo(x: number, y: number, z: number) {
    this.nozzle.position.set(x, y, z);
    this.rail.position.set(0, y + 2.6, z - 1.5);
    for (const eye of this.eyes) eye.rotation.set(this.busy ? 0.55 : -0.05, this.busy ? 0 : 0.35, 0);
  }
  add(id: PartId, bytes: Bytes) {
    const geometry = this.loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    this.exact.set(id, geometry);
    this.waiting.push(id);
    this.printing ??= this.print();
    return this.printing;
  }
  async print() {
    const { stage, run } = this;
    while (this.waiting.length && run === this.run) {
      const id = sure(this.waiting.shift(), 'A waiting part'),
        { size } = sure(
          sure(this.plan, 'The plan').parts.find((part) => part.id === id),
          `Part ${id}`,
        ),
        tall = size[2],
        round = size[0] / 20 - 0.4;
      const geometry = sure(this.exact.get(id), `The shape of ${id}`),
        material = plastic(id === 'reservoir' ? '#cfeef2' : sure(this.color, 'The colour'), {
          clear: id === 'reservoir',
        }),
        item = this.stand(geometry, material);
      geometry.computeBoundingBox();
      const middle = sure(geometry.boundingBox, 'The bounding box').getCenter(new THREE.Vector3());
      sure(item.children[0], 'The mesh').position.set(-middle.x * CAD_SCALE, 0, middle.y * CAD_SCALE);
      printTo(material, 0);
      this.items.add(item);
      this.busy = true;
      this.light.intensity = 90;
      const turns = 5 + tall / 25;
      await stage.play(
        700 + tall * 5,
        (t) => {
          if (run !== this.run) return;
          const layer = t * (tall + 2),
            turn = t * turns * Math.PI * 2;
          printTo(material, layer);
          this.nozzleTo(Math.cos(turn) * round, Math.max(0.1, layer * CAD_SCALE), Math.sin(turn) * round);
        },
        { ease: (t) => t },
      );
      if (run !== this.run) return;
      printAll(material);
      this.light.intensity = 0;
      this.onDone?.(id);
      const to = sure(this.shelf.get(id), 'The shelf spot'),
        ghost = this.ghosts.get(id);
      stage.play(520, (t) => {
        item.position.lerpVectors(new THREE.Vector3(), to, t);
        item.position.y += Math.sin(t * Math.PI) * 9;
        item.scale.set(1 + Math.sin(t * Math.PI) * 0.06, 1 - Math.sin(t * Math.PI) * 0.06, 1);
        if (ghost) ghost.visible = t < 0.8;
        if (t === 1 && run === this.run) this.shelved.add(item);
      });
      await stage.play(260, () => {});
    }
    if (run !== this.run) return;
    this.printing = null;
    this.park();
  }
  clear() {
    this.run++;
    this.waiting = [];
    this.printing = null;
    this.items.clear();
    this.ghosts.clear();
    this.shelved.clear();
    for (const geometry of this.exact.values()) geometry.dispose();
    this.exact = new Map();
    this.light.intensity = 0;
  }
}
