// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { keysOf, sure } from '../typed.ts';
import { Film, GRAIN } from './film.ts';
import { distanceFor, FIELD_OF_VIEW, openView, type Point } from './framing.ts';
import { blurredLeaf } from './leaves.ts';
import { LEVELS, Pace } from './pace.ts';
import { randomFrom } from './random.ts';
import { crashedLately, rememberCrash } from './saved.ts';
import { snowCover, snowfall, snowUnder } from './snow.ts';
import { fadeOut, glow, windowLight, wood } from './textures.ts';

const MOODS = {
  morning: {
    top: '#6fc3b8',
    middle: '#d9ecc4',
    bottom: '#8db98a',
    sun: '#ffeabf',
    sunPower: 3700,
    sky: '#d8f1ea',
    soil: '#b98a5c',
    fill: 1.1,
    room: 0.5,
    mote: '#fff6d8',
    moteSize: 0.5,
    bloom: 0.12,
    exposure: 0.95,
    table: '#ffffff',
    jungle: '#3f8f63',
    snow: 0,
  },
  golden: {
    top: '#e8674f',
    middle: '#ffb45e',
    bottom: '#8c3b3f',
    sun: '#ffbd84',
    sunPower: 4300,
    sky: '#ffc08f',
    soil: '#8a4634',
    fill: 0.75,
    room: 0.36,
    mote: '#ffdf9b',
    moteSize: 0.7,
    bloom: 0.3,
    exposure: 1,
    table: '#ffe2c8',
    jungle: '#7a3a35',
    snow: 0,
  },
  night: {
    top: '#070f26',
    middle: '#1b3a5c',
    bottom: '#0d1a30',
    sun: '#8fb4ff',
    sunPower: 2600,
    sky: '#4467b0',
    soil: '#1c2540',
    fill: 0.7,
    room: 0.16,
    mote: '#d9ff7a',
    moteSize: 1.15,
    bloom: 0.75,
    exposure: 1.05,
    table: '#7186b8',
    jungle: '#0d2b33',
    snow: 0,
  },
  snow: {
    top: '#7f9fc4',
    middle: '#cfdeec',
    bottom: '#a9bfd6',
    sun: '#ffe3c4',
    sunPower: 2300,
    sky: '#cfe0f5',
    soil: '#9fb2cc',
    fill: 0.62,
    room: 0.34,
    mote: '#ffffff',
    moteSize: 0,
    bloom: 0,
    exposure: 0.92,
    table: '#dfe8f5',
    jungle: '#4c7a86',
    snow: 1,
  },
};
export type MoodName = keyof typeof MOODS;
export const MOOD_NAMES = keysOf(MOODS);
export interface Margins {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface View {
  target: THREE.Vector3;
  width: number;
  height: number;
  turn?: number;
  tilt?: number;
  corners?: Point[] | undefined;
}
export interface PlayOptions {
  delay?: number;
  ease?: (t: number) => number;
}
interface Task {
  start: number;
  duration: number;
  draw: (t: number) => void;
  ease: (t: number) => number;
  resolve: () => void;
}
interface Orbit {
  target: THREE.Vector3;
  distance: number;
  turn: number;
  tilt: number;
}
const TABLE = -1.5;
const SOFTWARE_RATIO = 0.4;
const SOFTWARE_FRAME_MS = 100;
const SHARPEST_RATIO = 2;
const COARSEST_RATIO = 0.8;
const SHADOW_SIZE = 2048;
const GIVE_UP_MS = 5000;
const FAR = 2000;
const CLOSE_ENOUGH = 260;
const REST_AFTER_MS = 1500;

const CRASHING_DRIVER = /PowerVR.*DXT-48-1536.*OpenGL ES.*25\.3@6908880/;

const graphicsCard = () => {
  const gl = document.createElement('canvas').getContext('webgl2'),
    info = gl?.getExtension('WEBGL_debug_renderer_info'),
    name = String(info ? gl?.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return { name, software: /swiftshader|llvmpipe|software/i.test(name) };
};

const backdrop = () => {
  const uniforms = {
    top: { value: new THREE.Color() },
    middle: { value: new THREE.Color() },
    bottom: { value: new THREE.Color() },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 top; uniform vec3 middle; uniform vec3 bottom; varying vec3 at;
        ${GRAIN}
        void main() {
          float h = at.y * 1.6;
          vec3 shade = h > 0.0 ? mix(middle, top, smoothstep(0.0, 0.75, h)) : mix(middle, bottom, smoothstep(0.0, 0.7, -h));
          float sun = pow(max(0.0, dot(at, normalize(vec3(-0.55, 0.42, -0.72)))), 14.0);
          gl_FragColor = vec4((shade + sun * 0.22 * middle) * (1.0 + grain(gl_FragCoord.xy) / 32.0), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  return Object.assign(dome, { uniforms });
};

const table = () => {
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(170, 96),
    new THREE.MeshStandardMaterial({
      map: wood(),
      roughness: 0.62,
      alphaMap: fadeOut(),
      transparent: true,
    }),
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = TABLE;
  top.receiveShadow = true;
  return top;
};

const contactShadow = () => {
  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      color: '#1a0f08',
      alphaMap: fadeOut(),
      opacity: 0.5,
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = TABLE + 0.04;
  shade.visible = false;
  return shade;
};

const motes = (sprite: THREE.Texture) => {
  const count = 170,
    random = randomFrom(77),
    seeds = new Float32Array(count * 4),
    places = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const turn = random() * 6.283,
      reach = 8 + random() * 62;
    places.set([Math.cos(turn) * reach, random() * 85, Math.sin(turn) * reach], i * 3);
    seeds.set([random() * 6.283, 0.3 + random(), random(), 0.4 + random()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const uniforms = {
    time: { value: 0 },
    size: { value: 1 },
    blink: { value: 0 },
    tint: { value: new THREE.Color() },
    sprite: { value: sprite },
    scale: { value: 1 },
  };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: `
        attribute vec4 seed; uniform float time; uniform float size; uniform float blink; uniform float scale; varying float shine;
        void main() {
          vec3 p = position + vec3(sin(time * 0.21 * seed.y + seed.x) * 5.0, sin(time * 0.17 + seed.x * 3.0) * 4.0, cos(time * 0.19 * seed.y + seed.x) * 5.0);
          shine = mix(0.5, pow(0.5 + 0.5 * sin(time * (1.2 + seed.z * 2.0) + seed.x * 5.0), 3.0) * 1.6, blink);
          vec4 seen = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = size * seed.w * scale / -seen.z;
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `
        uniform sampler2D sprite; uniform vec3 tint; varying float shine;
        void main() { gl_FragColor = vec4(tint * shine, texture2D(sprite, gl_PointCoord).a * shine); }`,
    }),
  );
  points.frustumCulled = false;
  return Object.assign(points, { uniforms });
};

const farLights = (sprite: THREE.Texture) => {
  const random = randomFrom(51),
    group = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const light = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sprite,
        transparent: true,
        opacity: 0.05 + random() * 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const turn = random() * 6.283;
    light.position.set(Math.cos(turn) * 260, -30 + random() * 190, Math.sin(turn) * 260);
    light.renderOrder = -1;
    light.scale.setScalar(18 + random() * 46);
    group.add(light);
  }
  return group;
};

const jungle = () => {
  const random = randomFrom(63),
    map = blurredLeaf(),
    group = new THREE.Group(),
    materials: THREE.SpriteMaterial[] = [];
  for (let i = 0; i < 74; i++) {
    const turn = (i / 74) * 6.283 + random() * 0.2,
      high = i % 3 === 0,
      size = 60 + random() * 90;
    const leaf = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        opacity: 0.35 + random() * 0.5,
        depthWrite: false,
        rotation: high ? random() * 1.6 - 0.8 : Math.PI + random() * 2.2 - 1.1,
      }),
    );
    leaf.position.set(Math.cos(turn) * 330, high ? 130 + random() * 60 : -40 + random() * 60, Math.sin(turn) * 330);
    leaf.scale.set(size, size * 1.25, 1);
    leaf.renderOrder = -2;
    group.add(leaf);
    materials.push(leaf.material);
  }
  return Object.assign(group, { materials });
};

export class Stage {
  host: HTMLElement;
  still: boolean;
  card = graphicsCard();
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, FAR);
  sky: ReturnType<typeof backdrop>;
  table: ReturnType<typeof table>;
  motes: ReturnType<typeof motes>;
  farLights: THREE.Group;
  snowCover: ReturnType<typeof snowCover>;
  snowfall: ReturnType<typeof snowfall>;
  jungle: ReturnType<typeof jungle>;
  sun: THREE.SpotLight;
  window: THREE.CanvasTexture;
  back: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
  contact = contactShadow();
  room: THREE.WebGLRenderTarget | undefined;
  film: Film | null;
  view: Orbit = { target: new THREE.Vector3(0, 12, 0), distance: 90, turn: -0.35, tilt: 0.2 };
  goal: Orbit & { zoom: number } = {
    target: new THREE.Vector3(0, 12, 0),
    distance: 90,
    turn: -0.35,
    tilt: 0.2,
    zoom: 1,
  };
  margins: Margins = { left: 0, right: 0, top: 0, bottom: 0 };
  shake = 0;
  steady = false;
  tasks = new Set<Task>();
  frameListeners: ((time: number, step: number) => void)[] = [];
  mood = { ...MOODS.morning };
  moodName: MoodName = 'morning';
  pace = new Pace();
  fence: WebGLSync | null = null;
  awakeUntil = 0;
  last: number;
  onResize: (() => void) | undefined;
  onGone: (() => void) | undefined;
  constructor(host: HTMLElement, { still }: { still: boolean }) {
    this.host = host;
    this.still = still;
    const { name, software } = this.card;
    THREE.Texture.DEFAULT_ANISOTROPY = software ? 1 : 8;
    this.renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
    });
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.localClippingEnabled = true;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    host.replaceChildren(this.renderer.domElement);
    this.lightRoom();
    const sprite = glow();
    this.sky = backdrop();
    this.table = table();
    this.motes = motes(sprite);
    this.farLights = farLights(sprite);
    this.snowCover = snowCover();
    for (const ground of [this.table, this.snowCover]) ground.renderOrder = -1;
    this.snowfall = snowfall(sprite);
    this.jungle = jungle();
    this.sun = new THREE.SpotLight('#ffffff', 1, 0, 0.42, 0.55, 1.35);
    this.sun.position.set(-62, 112, 74);
    this.sun.target.position.set(0, 14, -4);
    this.window = windowLight();
    this.sun.map = this.window;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.12;
    this.sun.shadow.radius = 1.6;
    this.sun.shadow.camera.near = 40;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
    this.sun.castShadow = !(software || CRASHING_DRIVER.test(name) || crashedLately(name));
    this.renderer.shadowMap.enabled = this.sun.castShadow;
    this.back = new THREE.DirectionalLight('#ffffff', 0.9);
    this.back.position.set(46, 58, -70);
    this.fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
    this.scene.add(
      this.sky,
      this.table,
      this.contact,
      this.jungle,
      this.motes,
      this.snowCover,
      this.snowfall,
      this.farLights,
      this.sun,
      this.sun.target,
      this.back,
      this.fill,
    );
    this.film = software ? null : new Film(this.renderer);
    this.jungle.visible = !software;
    this.farLights.visible = !software;
    this.setMood('morning', true);
    this.stir();
    for (const event of ['pointermove', 'pointerdown', 'keydown', 'input', 'change', 'click', 'focusin'])
      addEventListener(event, () => this.stir());
    document.addEventListener('visibilitychange', () => this.pace.restart());
    this.surviveLoss();
    this.steer();
    new ResizeObserver(() => {
      this.resize();
      this.draw();
    }).observe(host);
    this.resize();
    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
  }
  ground({ x, z }: { x: number; z: number }) {
    return TABLE + this.mood.snow * snowUnder(x, z);
  }
  lightRoom() {
    if (this.card.software) return;
    this.room?.dispose();
    const painter = new THREE.PMREMGenerator(this.renderer),
      room = new RoomEnvironment();
    this.room = painter.fromScene(room, 0.04);
    this.scene.environment = this.room.texture;
    room.dispose();
    painter.dispose();
  }
  surviveLoss() {
    const { domElement } = this.renderer;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    domElement.addEventListener('webglcontextlost', () => {
      this.fence = null;
      if (!document.hidden) {
        rememberCrash(this.card.name);
        this.sun.castShadow = false;
      }
      waiting = setTimeout(() => this.onGone?.(), GIVE_UP_MS);
    });
    domElement.addEventListener('webglcontextrestored', () => {
      clearTimeout(waiting);
      this.fence = null;
      this.lightRoom();
      this.pace.restart();
      this.stir();
    });
  }
  async warmUp(lamps: THREE.Object3D) {
    const { renderer, scene, camera, film } = this;
    if (!film) return;
    for (const lit of [lamps.visible, !lamps.visible]) {
      const shown = lamps.visible;
      lamps.visible = lit;
      renderer.setRenderTarget(film.negative);
      const ready = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      lamps.visible = shown;
      await ready;
    }
  }
  keepPace(ms: number) {
    if (!this.film || document.hidden) return;
    const gl = this.renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext) || gl.isContextLost()) return;
    const busy = this.fence !== null && gl.getSyncParameter(this.fence, gl.SYNC_STATUS) !== gl.SIGNALED;
    gl.deleteSync(this.fence);
    this.fence = null;
    if (!this.pace.note(ms, busy)) return;
    this.film.glowing = this.level.glow;
    this.resize();
  }
  get level() {
    return sure(LEVELS[this.pace.level], 'The level of detail');
  }
  draw() {
    const { film, renderer, scene, camera } = this;
    if (!film) {
      renderer.render(scene, camera);
      return;
    }
    film.expose(scene, camera);
    const gl = this.renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext) || gl.isContextLost()) return;
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
  setMood(name: MoodName, now = false) {
    this.moodName = name;
    const to = MOODS[name],
      from = { ...this.mood };
    const mix = (key: keyof typeof to, t: number) => {
      const a = from[key],
        b = to[key];
      return typeof a === 'number' && typeof b === 'number'
        ? a + (b - a) * t
        : `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
    };
    const apply = (t: number) => {
      const blended: Record<keyof typeof to, number | string> = this.mood;
      for (const key of keysOf(to)) blended[key] = mix(key, t);
      const { mood } = this;
      for (const key of ['top', 'middle', 'bottom'] as const) this.sky.uniforms[key].value.set(mood[key]);
      this.sun.color.set(mood.sun);
      this.sun.intensity = mood.sunPower;
      this.back.color.set(mood.sun);
      this.fill.color.set(mood.sky);
      this.fill.groundColor.set(mood.soil);
      this.fill.intensity = mood.fill * (this.card.software ? 1.8 : 1);
      this.scene.environmentIntensity = mood.room;
      this.table.material.color.set(mood.table);
      for (const material of this.jungle.materials) material.color.set(mood.jungle);
      this.motes.uniforms.tint.value.set(mood.mote);
      this.motes.uniforms.size.value = mood.moteSize;
      this.motes.uniforms.blink.value = name === 'night' ? t : 1 - t;
      this.sun.map = mood.snow > 0.5 ? null : this.window;
      this.snowCover.visible = mood.snow > 0;
      this.snowfall.visible = mood.snow > 0;
      this.snowCover.scale.z = Math.max(0.01, mood.snow);
      this.snowCover.position.y = TABLE + 0.02;
      this.snowfall.uniforms.amount.value = mood.snow;
      if (this.film) this.film.glow.strength = mood.bloom;
      this.renderer.toneMappingExposure = mood.exposure;
    };
    if (now) apply(1);
    else this.play(1400, apply);
  }
  play(duration: number, draw: Task['draw'], { delay = 0, ease = (t) => t * t * (3 - 2 * t) }: PlayOptions = {}) {
    return new Promise<void>((resolve) => {
      const task = {
        start: performance.now() + (this.still ? 0 : delay),
        duration: this.still ? 1 : duration,
        draw,
        ease,
        resolve,
      };
      this.tasks.add(task);
    });
  }
  onFrame(listener: Stage['frameListeners'][number]) {
    this.frameListeners.push(listener);
  }
  lookAt({ target, width, height, turn = this.goal.turn, tilt = this.goal.tilt, corners = [] }: View) {
    const { clientWidth, clientHeight } = this.host,
      open = openView({ width: clientWidth, height: clientHeight, margins: this.margins });
    this.goal.target.copy(target);
    this.goal.distance = Math.max(
      height / (2 * open.up),
      width / (2 * open.across),
      distanceFor(corners, target, { turn, tilt }, open),
    );
    this.goal.turn = turn;
    this.goal.tilt = tilt;
  }
  steer() {
    const element = this.renderer.domElement;
    element.addEventListener('pointerdown', (event) => {
      element.setPointerCapture(event.pointerId);
      const start = { x: event.clientX, y: event.clientY, turn: this.goal.turn, tilt: this.goal.tilt };
      const move = (e: PointerEvent) => {
        this.goal.turn = start.turn - (e.clientX - start.x) * 0.006;
        this.goal.tilt = Math.min(1.25, Math.max(0.02, start.tilt + (e.clientY - start.y) * 0.004));
      };
      const end = () => {
        element.removeEventListener('pointermove', move);
        element.removeEventListener('pointerup', end);
        element.removeEventListener('pointercancel', end);
      };
      element.addEventListener('pointermove', move);
      element.addEventListener('pointerup', end);
      element.addEventListener('pointercancel', end);
    });
    element.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        this.goal.zoom = Math.min(1.8, Math.max(0.45, this.goal.zoom * Math.exp(event.deltaY * 0.0012)));
      },
      { passive: false },
    );
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const screen = window.devicePixelRatio || 1,
      ratio = this.card.software
        ? SOFTWARE_RATIO
        : Math.max(COARSEST_RATIO, Math.min(SHARPEST_RATIO, screen) * this.level.share);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.film?.resize({ width: w, height: h, ratio });
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (const { uniforms } of [this.motes, this.snowfall]) uniforms.scale.value = h * ratio * 1.8;
    this.stir();
    this.onResize?.();
  }
  setMargins(margins: Margins) {
    this.margins = margins;
  }
  project(point: THREE.Vector3) {
    const seen = point.clone().project(this.camera),
      { clientWidth: w, clientHeight: h } = this.host;
    return { x: (seen.x * 0.5 + 0.5) * w, y: (-seen.y * 0.5 + 0.5) * h };
  }
  resting(now: number) {
    const { view, goal, tasks } = this,
      far = view.target.distanceTo(goal.target) + Math.abs(view.distance - goal.distance * goal.zoom);
    if (tasks.size || far > 0.05 || Math.abs(view.turn - goal.turn) + Math.abs(view.tilt - goal.tilt) > 0.001)
      this.stir(now);
    return now > this.awakeUntil;
  }
  stir(now = performance.now()) {
    this.awakeUntil = now + REST_AFTER_MS;
  }
  moveCamera(step: number) {
    const { view, goal, camera, host, margins } = this,
      ease = this.still ? 1 : 1 - Math.exp(-step * 4.2);
    view.target.lerp(goal.target, ease);
    view.distance += (goal.distance * goal.zoom - view.distance) * ease;
    view.turn += (goal.turn - view.turn) * ease;
    view.tilt += (goal.tilt - view.tilt) * ease;
    const drift = this.still || this.steady ? 0 : Math.sin(this.last * 0.00016) * 0.05,
      flat = Math.cos(view.tilt) * view.distance;
    camera.position.set(
      view.target.x + Math.sin(view.turn + drift) * flat,
      view.target.y + Math.sin(view.tilt) * view.distance,
      view.target.z + Math.cos(view.turn + drift) * flat,
    );
    const scenery = Math.max(1, view.distance / CLOSE_ENOUGH);
    for (const part of [this.sky, this.jungle, this.farLights]) part.scale.setScalar(scenery);
    camera.far = FAR * scenery;
    if (this.shake > 0.001 && !this.still) {
      camera.position.y += Math.sin(this.last * 0.09) * this.shake;
      this.shake *= Math.exp(-step * 9);
    }
    camera.lookAt(view.target);
    const { clientWidth: w, clientHeight: h } = host;
    camera.setViewOffset(w, h, (margins.right - margins.left) / 2, (margins.bottom - margins.top) / 2, w, h);
    camera.updateMatrixWorld();
  }
  frame() {
    const now = performance.now();
    if (this.card.software && (now - this.last < SOFTWARE_FRAME_MS || this.resting(now))) return;
    const elapsed = (now - this.last) / 1000,
      step = Math.min(0.1, elapsed);
    this.keepPace(now - this.last);
    this.last = now;
    for (const task of this.tasks) {
      if (now < task.start) continue;
      const t = Math.min(1, (now - task.start) / task.duration);
      task.draw(task.ease(t));
      if (t < 1) continue;
      this.tasks.delete(task);
      task.resolve();
    }
    this.moveCamera(Math.min(1, elapsed));
    if (!this.still) for (const { uniforms } of [this.motes, this.snowfall]) uniforms.time.value = now / 1000;
    for (const listener of this.frameListeners) listener(now / 1000, step);
    this.draw();
  }
}
