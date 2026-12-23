// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { entriesOf, sure } from '../typed.ts';
import type { Pot } from './pot.ts';
import { KNOBS, type Shape } from './shape.ts';
import type { Stage } from './stage.ts';
import { cm } from './words.ts';

const UP = new THREE.Vector3(0, 1, 0);
const OVERSHOOT = 25;
const TAG_GAP = 28;
const STACKED_IS_SLIMMER = 18;
const MAY_SHIFT = 16;
const EDGE = 24;

type About = { step: 'pot' | 'pole'; label: string; hint: string; side: 1 | -1 };

const handles = <K extends string>(all: Record<K, About>): Readonly<Record<K, About>> => Object.freeze(all);
export const HANDLES = handles({
  floor: { step: 'pot', label: 'Pot floor', hint: 'inside, across the bottom', side: 1 },
  opening: { step: 'pot', label: 'Pot opening', hint: 'inside, across the top', side: 1 },
  soil: { step: 'pot', label: 'Soil depth', hint: 'from the floor to the soil', side: -1 },
  height: { step: 'pole', label: 'Climbing height', hint: 'above the soil', side: -1 },
  pole: { step: 'pole', label: 'Pole thickness', hint: 'across the pole', side: 1 },
  water: { step: 'pole', label: 'Water tank', hint: 'on top of the pole', side: 1 },
});

export type HandleName = keyof typeof HANDLES;
export type Spots = ReturnType<typeof spots>;

const across = (centre: THREE.Vector3, right: THREE.Vector3, reach: number) => ({
  at: centre.clone().addScaledVector(right, reach),
  from: centre.clone().addScaledVector(right, -reach),
  to: centre.clone().addScaledVector(right, reach),
  pull: right.clone().multiplyScalar(0.5),
});
const upwards = (foot: THREE.Vector3, tall: number) => {
  const to = foot.clone().addScaledVector(UP, tall);
  return { at: to.clone(), from: foot, to, pull: UP.clone() };
};
export const spots = ({ config, opening }: Shape, pot: Pot, axisZ: number, right: THREE.Vector3, lift: number) => {
  const axis = new THREE.Vector3(0, 0, axisZ),
    soil = config.soil_height / 10,
    height = (config.section_count * config.section_length) / 10,
    half = config.pole_d / 20,
    level = (y: number) => axis.clone().setY(y),
    towards = new THREE.Vector3(-right.z, 0, right.x),
    before = (y: number, thick: number) =>
      towards
        .clone()
        .multiplyScalar(Math.max(0, axisZ * towards.z + thick))
        .setY(y);
  const now = {
    floor: across(before(0.6, half + 1.8), right, config.pot_bottom_d / 20),
    opening: across(before(pot.height, half + 0.6), right, opening / 20),
    soil: upwards(new THREE.Vector3().addScaledVector(right, -pot.radius(pot.height) - 3), soil),
    height: upwards(level(soil).addScaledVector(right, -half - 2.6), height),
    pole: across(level(soil + height * 0.3), right, half),
    water: upwards(level(soil + height).addScaledVector(right, half + 2.6), config.reservoir_height / 10),
  };
  for (const { at, from, to } of Object.values(now)) for (const place of [at, from, to]) place.y += lift;
  return now;
};

interface Wiring {
  stage: Stage;
  read: (name: HandleName) => number;
  pull: (name: HandleName, value: number) => void;
  focus: (name: HandleName) => void;
  release: () => void;
  stride: (name: HandleName) => number;
}
type Item = ReturnType<Handles['make']>;

export class Handles {
  stage: Wiring['stage'];
  read: Wiring['read'];
  pull: Wiring['pull'];
  focus: Wiring['focus'];
  release: Wiring['release'];
  stride: Wiring['stride'];
  items: Item[];
  held: HandleName | null = null;
  spots: Spots | undefined;
  constructor(host: HTMLElement, { stage, read, pull, focus, release, stride }: Wiring) {
    this.stride = stride;
    this.stage = stage;
    this.read = read;
    this.pull = pull;
    this.focus = focus;
    this.release = release;
    this.items = entriesOf(HANDLES).map(([name, about]) => this.make(host, name, about));
  }
  make(host: HTMLElement, name: HandleName, about: About) {
    const root = document.createElement('div'),
      grip = document.createElement('button'),
      tag = document.createElement('label'),
      title = document.createElement('span'),
      input = document.createElement('input'),
      unit = document.createElement('small');
    root.className = `handle ${about.side < 0 ? 'left' : 'right'}`;
    root.dataset.knob = name;
    grip.type = 'button';
    grip.className = 'grip';
    grip.setAttribute('role', 'slider');
    grip.setAttribute('aria-label', about.label);
    grip.setAttribute('aria-valuemin', String(KNOBS[name].span[0] / 10));
    grip.setAttribute('aria-valuemax', String(KNOBS[name].span[1] / 10));
    const sideways = name === 'floor' || name === 'opening' || name === 'pole';
    grip.setAttribute('aria-orientation', sideways ? 'horizontal' : 'vertical');
    grip.textContent = sideways ? '↔' : '↕';
    tag.className = 'tag';
    title.textContent = about.label;
    input.type = 'number';
    input.step = '0.1';
    input.inputMode = 'decimal';
    input.setAttribute('aria-label', `${about.label} in cm`);
    unit.textContent = 'cm';
    tag.title = about.hint;
    tag.append(title, input, unit);
    root.append(grip, tag);
    host.append(root);
    const item = { name, about, root, grip, tag, input };
    for (const element of [grip, input]) element.addEventListener('focus', () => this.focus(name));
    root.addEventListener('pointerenter', () => {
      if (!this.held) this.focus(name);
    });
    input.addEventListener('change', () => {
      if (Number.isFinite(input.valueAsNumber)) this.pull(name, input.valueAsNumber * 10);
      this.release();
      this.write(item);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') input.blur();
    });
    grip.addEventListener('keydown', (event) => this.key(event, name));
    grip.addEventListener('pointerdown', (event) => this.grab(event, item));
    return item;
  }
  key(event: KeyboardEvent, name: HandleName) {
    const now = this.read(name),
      little = this.stride(name),
      lots = Math.max(10, little),
      [least, most] = KNOBS[name].span;
    const keys: Partial<Record<string, number>> = {
      ArrowUp: now + little,
      ArrowRight: now + little,
      ArrowDown: now - little,
      ArrowLeft: now - little,
      PageUp: now + lots,
      PageDown: now - lots,
      Home: least,
      End: most,
    };
    const wanted = keys[event.key];
    if (wanted === undefined) return;
    event.preventDefault();
    this.pull(name, wanted);
    this.release();
  }
  grab(event: PointerEvent, item: Item) {
    const { grip, name } = item;
    event.preventDefault();
    grip.focus({ preventScroll: true });
    grip.setPointerCapture(event.pointerId);
    this.held = name;
    item.root.classList.add('held');
    const slack = Math.max(OVERSHOOT, this.stride(name));
    let wanted = this.read(name),
      last = { x: event.clientX, y: event.clientY };
    const move = (e: PointerEvent) => {
      const { at, pull } = sure(this.spots, 'The handle spots')[name],
        here = this.stage.project(at),
        there = this.stage.project(at.clone().add(pull)),
        x = there.x - here.x,
        y = there.y - here.y;
      wanted += (((e.clientX - last.x) * x + (e.clientY - last.y) * y) / (x * x + y * y)) * 10;
      last = { x: e.clientX, y: e.clientY };
      this.pull(name, wanted);
      const now = this.read(name);
      wanted = Math.min(now + slack, Math.max(now - slack, wanted));
    };
    const end = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', end);
      grip.removeEventListener('pointercancel', end);
      this.held = null;
      item.root.classList.remove('held');
      this.release();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }
  write({ name, grip, input }: Item) {
    const value = this.read(name),
      text = (value / 10).toFixed(1);
    if (document.activeElement !== input) input.value = text;
    input.style.width = `${text.length * 0.58 + 0.12}em`;
    grip.setAttribute('aria-valuenow', text);
    grip.setAttribute('aria-valuetext', cm(value));
  }
  show(step: string, fixed: readonly HandleName[]) {
    for (const { root, name, about } of this.items) root.hidden = about.step !== step || fixed.includes(name);
  }
  refresh() {
    for (const item of this.items) this.write(item);
  }
  place(spotsNow: Spots) {
    this.spots = spotsNow;
    const { clientWidth: w, clientHeight: h } = this.stage.host,
      { top, bottom, left } = this.stage.margins;
    const seen = this.items
      .filter(({ root }) => !root.hidden)
      .map(({ name, root, about, tag }) => {
        const { offsetWidth: wide, offsetHeight: tall } = tag,
          { x, y } = this.stage.project(spotsNow[name].at),
          room = TAG_GAP + wide + (root.classList.contains('stacked') ? STACKED_IS_SLIMMER : 0),
          stacked = (about.side > 0 ? w - x : x - left) < room - MAY_SHIFT,
          under = stacked && name === 'floor',
          inner = stacked ? wide / 2 + 4 : 26,
          outer = stacked ? inner : TAG_GAP + wide,
          [before, after] = about.side > 0 ? [inner, outer] : [outer, inner],
          above = stacked && !under ? EDGE + tall : EDGE,
          below = under ? EDGE + tall : EDGE,
          at = {
            x: Math.min(w - after, Math.max(left + before, x)),
            y: Math.min(h - bottom - below, Math.max(top + above, y)),
          },
          start = stacked ? at.x - wide / 2 : about.side > 0 ? at.x + 26 : at.x - TAG_GAP - wide,
          high = stacked ? at.y + (under ? 26 : -28 - tall) : at.y - 29;
        return { root, tag, tall, stacked, at, start, end: start + wide + 8, high };
      });
    const placed: { start: number; end: number; high: number; low: number }[] = [];
    for (const { root, tag, tall, stacked, at, start, end, high } of seen.toSorted((a, b) => a.high - b.high)) {
      let now = high;
      for (const other of placed)
        if (start < other.end && end > other.start && now < other.low && now + tall > other.high) now = other.low;
      placed.push({ start, end, high: now, low: now + tall + 2 });
      root.classList.toggle('stacked', stacked);
      root.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
      tag.style.translate = now === high ? '' : `${stacked ? '-50%' : '0'} ${(now - high).toFixed(1)}px`;
    }
  }
}
