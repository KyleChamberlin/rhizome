// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafTextures } from './leaves.ts';
import { type Age, type Bud, budsOf, SPECIES, type Species, type SpeciesId, TALLEST } from './species.ts';

const LEAVES = 60;
const STEM_STEPS = 460;
const STEM_SIDES = 7;
const AGES = [0, 1, 2] satisfies Age[];

const leafSheet = () => {
  const sheet = new THREE.PlaneGeometry(1, 1.25, 12, 16).translate(0, -0.47, 0),
    position = sheet.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    position.setZ(i, -Math.abs(x) * 0.34 + x * x * 0.24 - y * y * 0.24 + Math.sin(y * 9 + Math.abs(x) * 7) * 0.014);
  }
  sheet.computeVertexNormals();
  return sheet;
};

const visible = <M extends THREE.Mesh>(mesh: M) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
};

const withUnderside = <M extends THREE.Material>(material: M) => {
  const under = { value: new THREE.Vector4() };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.under = under;
    const after = (chunk: string, code: string) => {
      const include = `#include <${chunk}>`;
      shader.fragmentShader = shader.fragmentShader.replace(include, `${include}\n${code}`);
    };
    after('common', 'uniform vec4 under;');
    after('map_fragment', 'if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, under.rgb, under.a);');
    after('emissivemap_fragment', 'if (!gl_FrontFacing) totalEmissiveRadiance *= 1.0 - under.a;');
  };
  material.customProgramCacheKey = () => 'underside';
  return Object.assign(material, { under });
};

const leafMesh = (sheet: THREE.PlaneGeometry, smooth: boolean) =>
  visible(
    new THREE.InstancedMesh(
      sheet,
      withUnderside(
        new THREE.MeshPhysicalMaterial({
          alphaTest: 0.5,
          alphaToCoverage: smooth,
          side: THREE.DoubleSide,
          emissiveIntensity: 0.1,
        }),
      ),
      LEAVES,
    ),
  );
type Leaves = ReturnType<typeof leafMesh>;

export class Plant {
  group = new THREE.Group();
  stemMaterial: THREE.MeshStandardMaterial;
  stalkMaterial: THREE.MeshStandardMaterial;
  stem: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  leaves: [young: Leaves, grown: Leaves, old: Leaves];
  stalks: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
  roots: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  gust = 0;
  height = 0;
  goal = 0;
  id: SpeciesId = 'monstera';
  species: Species = SPECIES.monstera;
  buds: (Bud & { slot: number })[] = [];
  key: string | null = null;
  axis = 0;
  soil = 0;
  pole = 0;
  path: THREE.CatmullRomCurve3 | undefined;
  away = false;
  constructor({ smooth }: { smooth: boolean }) {
    this.stemMaterial = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    this.stalkMaterial = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.stem = visible(new THREE.Mesh(new THREE.BufferGeometry(), this.stemMaterial));
    const sheet = leafSheet();
    this.leaves = [leafMesh(sheet, smooth), leafMesh(sheet, smooth), leafMesh(sheet, smooth)];
    this.stalks = visible(
      new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.11, 0.17, 1, 6).translate(0, 0.5, 0),
        this.stalkMaterial,
        LEAVES,
      ),
    );
    this.roots = visible(
      new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#a98a58', roughness: 0.9 })),
    );
    this.group.add(this.stem, ...this.leaves, this.stalks, this.roots);
    this.become('monstera');
  }
  become(id: SpeciesId) {
    this.id = id;
    this.species = SPECIES[id];
    this.buds = budsOf(id).map((bud) => Object.assign(bud, { slot: 0 }));
    this.key = null;
    const { stem, under, rough = 0.42, sheen = 0.4 } = this.species;
    this.stemMaterial.color.set(stem.color);
    this.stalkMaterial.color.set(stem.stalk ?? stem.color);
    const maps = leafTextures(id),
      color = new THREE.Color(),
      filled: [number, number, number] = [0, 0, 0];
    for (const age of AGES) {
      const mesh = this.leaves[age];
      mesh.material.map = maps[age];
      mesh.material.emissiveMap = maps[age];
      mesh.material.emissive.set(this.species.colors[0]);
      mesh.material.sheenColor.set(this.species.vein);
      mesh.material.roughness = rough;
      mesh.material.sheen = sheen;
      const { r, g, b } = new THREE.Color(under ?? '#000000');
      mesh.material.under.value.set(r, g, b, under ? 0.8 : 0);
      mesh.material.needsUpdate = true;
    }
    for (const [i, bud] of this.buds.entries()) {
      bud.slot = filled[bud.age]++;
      this.leaves[bud.age].setColorAt(bud.slot, color.setHSL(0.2 + bud.phase * 0.012, 0.12, 0.88 - (i % 5) * 0.05));
    }
    for (const age of AGES) {
      const mesh = this.leaves[age];
      mesh.count = filled[age];
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.stalks.count = this.buds.length;
  }
  get span() {
    const { stalk } = this.species,
      shown = this.buds.filter(({ y }) => y < this.goal);
    return 2 * (this.pole + Math.max(0, ...shown.map(({ size }) => size * (stalk + 0.76))));
  }
  place({ axis, pole, soil }: { axis: number; pole: number; soil: number }) {
    if (this.key === [axis, pole, soil].join()) return;
    this.key = [axis, pole, soil].join();
    this.axis = axis;
    this.soil = soil;
    this.pole = pole;
    this.path = new THREE.CatmullRomCurve3(
      Array.from({ length: 90 }, (_, i) => {
        const y = (i / 89) * TALLEST;
        return this.stemPoint(y - (y < 4 ? 1 : 0));
      }),
    );
    this.stem.geometry.dispose();
    this.stem.geometry = new THREE.TubeGeometry(this.path, STEM_STEPS, this.species.stem.radius, STEM_SIDES);
    this.roots.geometry.dispose();
    this.roots.geometry = mergeGeometries(
      this.buds.map((bud) => {
        const from = this.stemPoint(bud.y),
          side = Math.sin(bud.phase) * 1.4,
          to = new THREE.Vector3(side, this.soil + bud.y - 1.2 - (bud.phase % 1), axis + pole * 0.72);
        const middle = from
          .clone()
          .lerp(to, 0.5)
          .add(new THREE.Vector3(side * 0.6, -1.2, 0.8));
        return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 8, 0.11, 5);
      }),
    );
  }
  stemPoint(y: number) {
    const wander = Math.sin(y * 0.16) * 0.5 + Math.sin(y * 0.071 + 1) * 0.25,
      reach = this.pole + 0.28 + this.species.stem.radius,
      lean = Math.exp(-y * 0.22) * 4.5;
    return new THREE.Vector3(Math.sin(wander) * reach, this.soil + y, this.axis + Math.cos(wander) * reach + lean);
  }
  grow(goal: number) {
    this.goal = Math.min(goal, TALLEST - 5);
  }
  rustle(strength: number) {
    this.gust = Math.min(1.6, this.gust + strength);
  }
  update(time: number, step: number, still: boolean) {
    if (!this.path) return;
    this.height += (this.goal - this.height) * (still ? 1 : 1 - Math.exp(-step * 3.4));
    this.gust *= Math.exp(-step * 1.6);
    this.stem.geometry.setDrawRange(0, Math.floor((Math.max(0, this.height) / TALLEST) * STEM_STEPS) * STEM_SIDES * 6);
    const rootsShown = this.buds.filter((bud) => bud.y < this.height - 3).length;
    this.roots.geometry.setDrawRange(0, rootsShown * 8 * 5 * 6);
    this.group.visible = this.height > 0.4 && !this.away;
    const wind = still ? 0 : 1,
      matrix = new THREE.Matrix4(),
      at = new THREE.Vector3(),
      out = new THREE.Vector3(),
      tip = new THREE.Vector3(),
      face = new THREE.Vector3(),
      side = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      lean = new THREE.Quaternion(),
      scale = new THREE.Vector3();
    for (const [i, bud] of this.buds.entries()) {
      const wanted = bud.y < this.height - 0.5 ? Math.min(1, 0.5 + (this.height - bud.y) / 12) : 0;
      if (still) bud.grown = wanted;
      else {
        bud.speed += ((wanted - bud.grown) * 70 - bud.speed * 9) * step;
        bud.grown = Math.max(0, bud.grown + bud.speed * step);
      }
      const node = this.stemPoint(bud.y),
        sway =
          wind * (Math.sin(time * 1.1 + bud.phase) * 0.05 + Math.sin(time * 5.2 + bud.phase * 3) * 0.13 * this.gust),
        heading = bud.turn + sway;
      out.set(Math.sin(heading), 0, Math.cos(heading));
      const { stalk, wide, droop = 0.78, rise = 0.5 } = this.species,
        size = bud.size * bud.grown,
        unfurled = wide * Math.min(1, bud.grown) ** 1.6,
        reach = size * stalk,
        thick = Math.min(1, bud.grown) * (0.7 + size / 22);
      at.copy(node)
        .addScaledVector(out, reach)
        .addScaledVector(up, reach * rise);
      face.copy(at).sub(node);
      lean.setFromUnitVectors(up, side.copy(face).normalize());
      matrix.compose(node, lean, scale.set(thick, face.length() || 0.001, thick));
      this.stalks.setMatrixAt(i, matrix);
      tip
        .copy(out)
        .multiplyScalar(0.75)
        .addScaledVector(up, -droop + sway * 1.6);
      face.set(Math.sin(heading * 0.5) * 0.8, 0.55, Math.cos(heading * 0.5) * 0.8);
      side.crossVectors(tip, face).normalize().multiplyScalar(-1);
      side.applyAxisAngle(face.normalize(), bud.roll + sway * 2);
      tip.crossVectors(face, side).normalize();
      matrix
        .makeBasis(side.multiplyScalar(size * unfurled), tip.multiplyScalar(size), face.multiplyScalar(size))
        .setPosition(at);
      this.leaves[bud.age].setMatrixAt(bud.slot, matrix);
    }
    for (const mesh of this.leaves) mesh.instanceMatrix.needsUpdate = true;
    this.stalks.instanceMatrix.needsUpdate = true;
  }
}
