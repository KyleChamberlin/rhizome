// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PLANTS, SPECIES } from '../site/beta/species.ts';
import { BASE_WALL, mixFor, pebblesFit, recipe } from '../site/growing.ts';
import { howTo, type StepId } from '../site/how-to.ts';
import { type Config, DEFAULT, PRESETS, referencePlan } from '../site/model.ts';
import { amazon, designFrom, disclosure, shoppingLink, supplies } from '../site/supplies.ts';
import { sure } from '../site/typed.ts';

const plan = (config: Partial<Config> = {}) => referencePlan({ ...DEFAULT, ...config });
const step = (id: StepId, config: Partial<Config> = {}) => howTo(plan(config)).find((each) => each.id === id);
const names = (config: Partial<Config> = {}) => supplies(plan(config)).map(({ name }) => name);
const NARROW = { pole_d: 60, rod_d: 25 };

test('the buried tube gets clay pebbles, and moss is named as good too', () => {
  const { title, text } = sure(step('filling'));
  assert.match(title, /clay pebbles/);
  assert.match(text, /LECA/);
  assert.match(text, /moss.*works too/);
  assert(!/handful of moss/.test(text));
});
test('without a stick, moss at the bottom keeps the pebbles in', () => {
  assert.match(sure(step('filling', { reinforcement: false })).text, /handful of moss/);
});
test('beside a thick stick there is no room for pebbles, so the tube gets moss', () => {
  assert(!pebblesFit(plan(NARROW).config));
  assert.match(sure(step('filling', NARROW)).title, /moss/);
  assert(!names(NARROW).includes('Clay pebbles (LECA)'));
  assert(names().includes('Clay pebbles (LECA)'));
});
test('the wall of the tube is as thick as in the CAD file', () => {
  const cad = readFileSync(new URL('../cad/rhizome.scad', import.meta.url), 'utf8');
  assert(cad.includes(`\nbase_wall = ${BASE_WALL};`));
});
test('stones go on the foot before the tube and the pot are filled, if there is room for them', () => {
  const ids = howTo(plan()).map(({ id }) => id);
  assert.deepEqual(ids.slice(ids.indexOf('stick'), ids.indexOf('soil') + 1), ['stick', 'stones', 'filling', 'soil']);
  assert.equal(
    howTo(referencePlan(PRESETS.test)).find(({ id }) => id === 'stones'),
    undefined,
  );
  assert(!supplies(referencePlan(PRESETS.test)).some(({ name }) => name === 'Heavy stones'));
});
test('every plant has a mix of its own with a source, and the planting step names it', () => {
  for (const id of PLANTS) {
    const { leaf, name } = SPECIES[id],
      mix = mixFor(leaf);
    assert.match(mix.source.url, /^https:/);
    const { text } = sure(step('soil', { leaf_shape: leaf }));
    assert(text.includes(name) && text.includes(recipe(mix)), text);
  }
});
test('a pole for any plant gets the mix that suits most climbers', () => {
  for (const leaf_shape of [0, 8]) {
    const { text } = sure(step('soil', { leaf_shape }));
    assert.match(text, /Most climbers like equal parts of orchid bark, perlite and coco coir/);
  }
});
test('the shopping list holds what the steps ask for, in amounts for this pot', () => {
  const list = supplies(plan({ leaf_shape: SPECIES.phlebodium.leaf })),
    amount = (name: string) => sure(list.find((each) => each.name === name)).amount;
  assert.equal(amount('Potting mix for acid-loving plants'), 'About 1.5 litres');
  assert.equal(amount('Straight stick'), '2.54 cm thick, 47.4 cm long');
  assert.match(amount('Cord for the wick'), /^About \d+ cm/);
  assert(!names({ reinforcement: false }).includes('Straight stick'));
});
test('someone who adds to a pole buys nothing for the pot', () => {
  const { parts, ...rest } = plan(),
    more = { ...rest, parts: parts.filter(({ id }) => id === 'section') };
  assert.deepEqual(
    supplies(more).map(({ name }) => name),
    ['Sphagnum moss', 'Straight stick', 'Cord for the wick', 'Soft plant ties', 'Plastic for the printer'],
  );
});
test('the shopping list names the plastics that suit a pole and warns against PLA', () => {
  const { use } = sure(supplies(plan()).find(({ name }) => name === 'Plastic for the printer'));
  assert.match(use, /PETG, ASA or ABS, not PLA/);
});
test('a link carries the partner tag, and then the page has to say so', () => {
  assert.equal(amazon('orchid bark', ''), 'https://www.amazon.com/s?k=orchid+bark');
  assert.equal(amazon('orchid bark', 'plants-20'), 'https://www.amazon.com/s?k=orchid+bark&tag=plants-20');
  assert.equal(disclosure('plants-20'), 'As an Amazon Associate I earn from qualifying purchases.');
  assert.equal(disclosure(''), '');
});
test('the shopping list gets the whole design, and a broken address gets the standard one', () => {
  const { config } = plan({ ...PRESETS.compact, leaf_shape: 5 });
  assert.deepEqual(designFrom(new URL(shoppingLink(config), 'https://pole.test/').search), config);
  const { config: large } = plan({ pot_bottom_d: 240 });
  assert(plan(large).errors.length, 'too large for the printer');
  assert.deepEqual(designFrom(new URL(shoppingLink(large), 'https://pole.test/').search), large);
  for (const broken of ['', '?pole_d=wide', '?pole_d=9000', '?reinforcement=maybe'])
    assert.deepEqual(designFrom(broken), DEFAULT, broken);
});
