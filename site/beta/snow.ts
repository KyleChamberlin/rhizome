// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { randomFrom } from './random.ts';
import { fadeOut, snowCrust } from './textures.ts';

const FLAKES = 2600;
const REACH = 78;
const SKY = 105;
const LEVEL = 1.3;
const HOLLOW = new THREE.Color('#8ea9d4');
const CREST = new THREE.Color('#e9f0fb');

const lumps = (x: number, z: number) =>
  (Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16) + 0.5 * Math.sin(x * 0.47 - z * 0.38) + 0.25 * Math.sin(x * 0.9 + z)) /
  1.75;
const depth = (x: number, z: number) => {
  const far = Math.max(0, Math.hypot(x, z) - 34),
    dunes = 1 + 0.55 * Math.sin(x * 0.052 + 2) * Math.cos(z * 0.06 + 1);
  return LEVEL - 0.3 + lumps(x, z) * (0.3 + Math.min(1, far / 26) * 1.5) + (far / 40) ** 1.4 * 4.4 * dunes;
};

export const snowUnder = (x: number, z: number) => Math.max(LEVEL, depth(x, z) + 0.35);

export const snowCover = () => {
  const shape = new THREE.RingGeometry(0, 170, 160, 90),
    places = shape.getAttribute('position'),
    colors = new Float32Array(places.count * 3),
    shade = new THREE.Color();
  for (let i = 0; i < places.count; i++) {
    const x = places.getX(i),
      z = -places.getY(i);
    places.setZ(i, depth(x, z));
    shade.lerpColors(HOLLOW, CREST, Math.min(1, Math.max(0, 0.62 + lumps(x, z) * 0.75))).toArray(colors, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const cover = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
      bumpMap: snowCrust(),
      bumpScale: 2.2,
      alphaMap: fadeOut(),
      transparent: true,
    }),
  );
  cover.rotation.x = -Math.PI / 2;
  cover.receiveShadow = true;
  return cover;
};

export const snowOnRim = (inner: number, outer: number) => {
  const cap = new THREE.LatheGeometry(
      (
        [
          [outer + 0.12, -0.3],
          [outer + 0.05, 0.35],
          [outer - 0.45, 0.8],
          [inner + 0.35, 0.75],
          [inner - 0.1, 0.25],
          [inner, -0.3],
        ] satisfies [number, number][]
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      120,
    ),
    places = cap.getAttribute('position');
  for (let i = 0; i < places.count; i++) {
    const turn = Math.atan2(places.getX(i), places.getZ(i)),
      heap = 0.8 + 0.3 * Math.sin(turn * 5 + 1) + 0.2 * Math.sin(turn * 11);
    places.setY(i, places.getY(i) * heap);
  }
  cap.computeVertexNormals();
  return cap;
};

export const snowfall = (sprite: THREE.Texture) => {
  const random = randomFrom(24),
    places = new Float32Array(FLAKES * 3),
    seeds = new Float32Array(FLAKES * 4);
  for (let i = 0; i < FLAKES; i++) {
    const turn = random() * 6.283,
      reach = Math.sqrt(random()) * REACH;
    places.set([Math.cos(turn) * reach, random() * SKY, Math.sin(turn) * reach], i * 3);
    seeds.set([random() * 6.283, 5 + random() * 6, 0.5 + random(), 0.35 + random() ** 3 * 0.9], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const uniforms = {
    time: { value: 0 },
    scale: { value: 1 },
    amount: { value: 0 },
    sprite: { value: sprite },
  };
  const flakes = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
        attribute vec4 seed; uniform float time; uniform float scale; varying float shown;
        void main() {
          float high = mod(position.y - time * seed.y, ${SKY.toFixed(1)});
          vec3 p = vec3(
            position.x + sin(time * 0.5 * seed.z + seed.x) * 2.6 + sin(time * 0.13) * 3.0,
            high - 1.5,
            position.z + cos(time * 0.4 * seed.z + seed.x) * 2.6);
          shown = smoothstep(0.0, 3.0, high) * smoothstep(${SKY.toFixed(1)}, ${(SKY - 12).toFixed(1)}, high);
          vec4 seen = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min(seed.w * scale / -seen.z, scale * 0.02);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `
        uniform sampler2D sprite; uniform float amount; varying float shown;
        void main() { gl_FragColor = vec4(vec3(1.0), min(1.0, texture2D(sprite, gl_PointCoord).a * 1.7) * shown * amount * 0.95); }`,
    }),
  );
  flakes.frustumCulled = false;
  return Object.assign(flakes, { uniforms });
};
