// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { sure } from '../typed.ts';

const SAMPLES = 4;
const ACROSS = new THREE.Vector2(1, 0);
const UPWARDS = new THREE.Vector2(0, 1);
const COVER = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const GRAIN = `
  float grain(vec2 spot) { return fract(52.9829189 * fract(dot(spot, vec2(0.06711056, 0.00583715)))) - 0.5; }`;

const paint = (quad: FullScreenQuad, renderer: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget | null) => {
  renderer.setRenderTarget(to);
  quad.render(renderer);
};

class Glow extends UnrealBloomPass {
  quad = new FullScreenQuad();
  get light() {
    return sure(this.renderTargetsHorizontal[0]).texture;
  }
  gather(renderer: THREE.WebGLRenderer, picture: THREE.Texture) {
    const { quad, materialHighPassFilter: bright, compositeMaterial: sum } = this,
      set = (material: THREE.ShaderMaterial, name: string, value: unknown) => {
        sure(material.uniforms[name], name).value = value;
      };
    set(bright, 'tDiffuse', picture);
    set(bright, 'luminosityThreshold', this.threshold);
    quad.material = bright;
    paint(quad, renderer, this.renderTargetBright);
    let from = this.renderTargetBright;
    for (const [i, blur] of this.separableBlurMaterials.entries()) {
      quad.material = blur;
      for (const [direction, to] of [
        [ACROSS, sure(this.renderTargetsHorizontal[i])],
        [UPWARDS, sure(this.renderTargetsVertical[i])],
      ] as const) {
        set(blur, 'colorTexture', from.texture);
        set(blur, 'direction', direction);
        paint(quad, renderer, to);
        from = to;
      }
    }
    set(sum, 'bloomStrength', this.strength);
    set(sum, 'bloomRadius', this.radius);
    quad.material = sum;
    paint(quad, renderer, sure(this.renderTargetsHorizontal[0]));
  }
}

const colours = (renderer: THREE.WebGLRenderer) => {
  const gl = renderer.getContext(),
    small =
      gl instanceof WebGL2RenderingContext &&
      gl.getExtension('EXT_color_buffer_float') !== null &&
      Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES) ?? []).includes(SAMPLES);
  return small
    ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type }
    : { format: THREE.RGBAFormat, type: THREE.HalfFloatType };
};

export class Film {
  renderer: THREE.WebGLRenderer;
  negative: THREE.WebGLRenderTarget;
  glow = new Glow(new THREE.Vector2(256, 256), 0.2, 0.7, 1);
  glowing = true;
  print: FullScreenQuad;
  lit = { value: 1 };
  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.negative = new THREE.WebGLRenderTarget(4, 4, {
      ...colours(renderer),
      samples: SAMPLES,
      stencilBuffer: false,
      resolveDepthBuffer: false,
      storeMultisampledDepthBuffer: false,
    });
    this.print = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { picture: { value: this.negative.texture }, light: { value: this.glow.light }, lit: this.lit },
        depthTest: false,
        depthWrite: false,
        vertexShader: COVER,
        fragmentShader: `
          uniform sampler2D picture; uniform sampler2D light; uniform float lit; varying vec2 at;
          ${GRAIN}
          void main() {
            gl_FragColor = vec4(texture2D(picture, at).rgb + texture2D(light, at).rgb * lit, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb += grain(gl_FragCoord.xy) / 255.0;
          }`,
      }),
    );
  }
  resize({ width, height, ratio }: { width: number; height: number; ratio: number }) {
    this.negative.setSize(Math.floor(width * ratio), Math.floor(height * ratio));
    this.glow.setSize(width, height);
  }
  expose(scene: THREE.Scene, camera: THREE.Camera) {
    const { renderer, negative, glow } = this,
      shines = this.glowing && glow.strength > 0;
    renderer.setRenderTarget(negative);
    renderer.render(scene, camera);
    if (shines) glow.gather(renderer, negative.texture);
    this.lit.value = shines ? 1 : 0;
    paint(this.print, renderer, null);
  }
}
