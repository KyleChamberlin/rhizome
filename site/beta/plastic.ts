// SPDX-License-Identifier: MIT
import * as THREE from 'three';

export const FILAMENTS = Object.freeze({
  Fern: '#7fb069',
  Terracotta: '#d9774f',
  Cream: '#efe2c4',
  Lagoon: '#3f9aa6',
  Plum: '#8b5a8c',
  Charcoal: '#3a4144',
});
const DONE = 1e6;

export type Plastic = THREE.MeshPhysicalMaterial & { layer: { value: number } };

const layered = <M extends THREE.Material>(material: M, layer: Plastic['layer']) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.layer = layer;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float tall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntall = position.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float tall;\nuniform float layer;')
      .replace(
        '#include <clipping_planes_fragment>',
        'float blur = fwidth(tall / 1.3);\n#include <clipping_planes_fragment>\nif (tall > layer) discard;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float lines = tall / 1.3;
        float ridge = smoothstep(0.0, 0.4, abs(fract(lines) - 0.5) * 2.0);
        diffuseColor.rgb *= mix(1.0, mix(0.84, 1.03, ridge), 1.0 - smoothstep(0.25, 0.7, blur));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float printing = 1.0 - step(5.0e5, layer);
        float hot = printing * smoothstep(5.0, 0.0, layer - tall);
        if (!gl_FrontFacing) hot = max(hot, printing * 0.1);
        totalEmissiveRadiance += vec3(2.2, 0.6, 0.08) * hot;`,
      );
  };
  material.customProgramCacheKey = () => 'layered';
  return material;
};

export const plastic = (color: string, { clear = false } = {}): Plastic => {
  const layer = { value: DONE },
    material = layered(
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.46,
        clearcoat: 0.3,
        clearcoatRoughness: 0.35,
        side: THREE.DoubleSide,
        ...(clear ? { transparent: true, opacity: 0.26, depthWrite: false, roughness: 0.2 } : {}),
      }),
      layer,
    );
  return Object.assign(material, { layer });
};
export const printTo = (material: Plastic, height: number) => {
  material.layer.value = height;
};
export const printAll = (material: Plastic) => printTo(material, DONE);
