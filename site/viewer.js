// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

const color = {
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
  constructor(host) {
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
    this.loader = new STLLoader();
    this.geometries = new Map();
    this.materials = new Map();
  }
  // Drawing every frame would keep the processor busy while nothing moves.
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
  add(id, bytes, x, y, z, flip = false) {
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
    const m = new THREE.Mesh(this.geometries.get(id), this.materials.get(id));
    m.position.set(x, y, z);
    if (flip) m.rotation.x = Math.PI;
    this.group.add(m);
  }
  show(plan, meshes, mode, focus = 'assembly') {
    this.clear();
    const c = plan.config,
      d = plan.dimensions,
      gap = mode === 'exploded' ? 26 : 0;
    const add = (id, x = 0, y = 0, z = 0, flip = false) => this.add(id, meshes.get(id), x, y, z, flip);
    if (focus !== 'assembly') add(focus);
    else {
      add('anchor');
      add('base', d.anchor_x, 0, 22 + gap);
      for (let i = 0; i < c.section_count; i++) {
        const z = c.soil_height + i * c.section_length + (i + 2) * gap;
        add('section', d.anchor_x, 0, z);
        // Guide sits in male neck, z = shoulder + engagement - seat depth.
        if (c.reinforcement && meshes.has('rod_guide'))
          add('rod_guide', d.anchor_x, 0, z + c.section_length + 18 - 3.85);
      }
      const z = c.soil_height + c.section_count * c.section_length + (c.section_count + 2) * gap;
      add('reservoir', d.anchor_x, 0, z);
      add('lid', d.anchor_x, 0, z + c.reservoir_height + 2.4 + gap, true);
    }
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
