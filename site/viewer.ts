// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import type { Meshes } from './kit.ts';
import type { PartId, Plan } from './model.ts';
import { type Placed, placeParts } from './placement.ts';
import type { Bytes } from './stl.ts';
import { sure } from './typed.ts';

export type Mode = 'assembled' | 'exploded';

const color: Readonly<Record<PartId, number>> = {
  anchor: 0xa99d80,
  base: 0xb1a58a,
  section: 0x93ad80,
  reservoir: 0x567953,
  lid: 0xb4bf99,
  rod_guide: 0xd6ad71,
  test_male: 0xa99d80,
  test_female: 0xa99d80,
};
export class Viewer {
  host: HTMLElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  group: THREE.Group;
  grid: THREE.GridHelper;
  resize: ResizeObserver;
  stale = false;
  loader = new STLLoader();
  geometries = new Map<PartId, THREE.BufferGeometry>();
  materials = new Map<PartId, THREE.MeshStandardMaterial>();
  constructor(host: HTMLElement) {
    this.host = host;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x18241f);
    this.camera = new THREE.PerspectiveCamera(37, 1, 0.1, 20000);
    this.camera.up.set(0, 0, 1);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.replaceChildren(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0, 90);
    this.controls.addEventListener('change', () => this.invalidate());
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.invalidate());
    this.scene.add(new THREE.HemisphereLight(0xf0f7e4, 0x4f5c54, 2.25));
    const light = new THREE.DirectionalLight(0xfff1db, 2.7);
    light.position.set(2, -3, 5);
    this.scene.add(light);
    const fill = new THREE.DirectionalLight(0xcce5ef, 0.8);
    fill.position.set(-4, 2, 1);
    this.scene.add(fill);
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.grid = new THREE.GridHelper(1200, 30, 0x49594d, 0x2a3b30);
    this.grid.rotation.x = Math.PI / 2;
    this.grid.position.z = -1;
    this.scene.add(this.grid);
    this.resize = new ResizeObserver(() => {
      const { width, height } = host.getBoundingClientRect();
      if (width && height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height, false);
        this.invalidate();
      }
    });
    this.resize.observe(host);
    this.renderer.setAnimationLoop(() => {
      this.controls.update();
      if (!this.stale) return;
      this.stale = false;
      this.renderer.render(this.scene, this.camera);
    });
  }
  invalidate() {
    this.stale = true;
  }
  clear() {
    this.group.clear();
    for (const g of this.geometries.values()) g.dispose();
    for (const m of this.materials.values()) m.dispose();
    this.geometries.clear();
    this.materials.clear();
  }
  add(id: PartId, bytes: Bytes | undefined, x: number, z: number, flipped = false) {
    if (!bytes) return;
    if (!this.geometries.has(id)) {
      const g = this.loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      g.computeBoundingBox();
      this.geometries.set(id, g);
      this.materials.set(
        id,
        new THREE.MeshStandardMaterial({
          color: color[id] || 0x9eaf91,
          roughness: 0.76,
          metalness: 0,
          side: THREE.FrontSide,
        }),
      );
    }
    const m = new THREE.Mesh(sure(this.geometries.get(id), id), sure(this.materials.get(id), id));
    m.position.set(x, 0, z);
    if (flipped) m.rotation.x = Math.PI;
    this.group.add(m);
  }
  show(plan: Plan, meshes: Meshes, mode: Mode, focus: PartId | 'assembly' = 'assembly') {
    this.clear();
    const parts: Placed[] =
      focus === 'assembly' ? placeParts(plan, mode === 'exploded' ? 26 : 0) : [{ id: focus, x: 0, z: 0 }];
    for (const { id, x, z, flipped } of parts) this.add(id, meshes.get(id), x, z, flipped);
    this.invalidate();
    this.fit();
  }
  fit() {
    if (!this.group.children.length) return;
    const box = new THREE.Box3().setFromObject(this.group),
      center = box.getCenter(new THREE.Vector3()),
      size = box.getSize(new THREE.Vector3());
    const max = Math.max(size.x, size.y, size.z, 20),
      angle = (this.camera.fov * Math.PI) / 360;
    const distance = ((max / (2 * Math.tan(angle))) * 1.45) / Math.min(1, this.camera.aspect || 1);
    this.controls.target.copy(center);
    this.camera.position.copy(center).add(new THREE.Vector3(1, -1.8, 0.67).normalize().multiplyScalar(distance));
    this.camera.near = Math.max(0.1, distance / 2000);
    this.camera.far = distance * 15;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.invalidate();
  }
  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resize.disconnect();
    this.clear();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
