import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTS, startOf } from '../site/beta/acts.ts';
import { additions } from '../site/beta/shape.ts';
import { howTo, type Step, type StepId } from '../site/how-to.ts';
import { type Config, DEFAULT, type Plan, PRESETS, referencePlan } from '../site/model.ts';
import { sure } from '../site/typed.ts';

const ids = (plan: Plan) => howTo(plan).map(({ id }) => id);
const plan = (config: Partial<Config>) => referencePlan({ ...DEFAULT, ...config });
const textOf = (steps: Step[], id: StepId) => sure(steps.find((step) => step.id === id)).text;

test('a whole pole is built from the test rings up to the plant', () => {
  assert.deepEqual(ids(plan({ section_count: 1 })), [
    'rings',
    'foot',
    'tube',
    'stick',
    'stones',
    'filling',
    'soil',
    'section',
    'guide',
    'moss',
    'wick',
    'glass',
    'tank',
    'water',
    'tie',
    'climb',
  ]);
});
test('more sections are the same step again', () => {
  const steps = howTo(plan({ section_count: 4 }));
  assert.equal(sure(steps.find(({ id }) => id === 'again')).title, 'Do the same 3 more times');
  assert.equal(steps.filter(({ id }) => id === 'section').length, 1);
});
test('every piece goes in with its narrow end down, and the moss leaves room for the next', () => {
  const steps = howTo(plan({}));
  for (const id of ['rings', 'tube', 'section', 'tank'] as const) assert.match(textOf(steps, id), /narrow end/i);
  for (const id of ['filling', 'moss'] as const) assert.match(textOf(steps, id), /2 cm below the rim/);
});
test('without a stick nobody reads about a stick', () => {
  const steps = howTo(plan({ reinforcement: false }));
  assert(!steps.some(({ id, title, text }) => ['stick', 'guide'].includes(id) || /stick/i.test(title + text)));
});
test('a measured stick is named as exactly as it was measured', () => {
  assert.match(textOf(howTo(plan({ rod_d: 25.4 })), 'stick'), /stick of 2\.54 cm thick/);
  assert.match(textOf(howTo(plan({ rod_d: 25 })), 'stick'), /stick of 2\.5 cm thick/);
});
test('the stick stands on the foot and ends inside the narrow end of the tank', () => {
  for (const section_count of [1, 2, 5]) {
    const { config } = plan({ section_count }),
      long = Number(sure(textOf(howTo(plan({ section_count })), 'stick').match(/([\d.]+) cm long/))[1]) * 10,
      top = 3 + long - (config.soil_height + section_count * config.section_length);
    assert(top >= -12 && top <= -2, `${top} mm above the rim of the last section`);
  }
});
test('the wick reaches from the bottom of the tank over the chimney to the moss', () => {
  for (const config of Object.values(PRESETS)) {
    const { reservoir_height: tall } = config,
      long = Number(sure(textOf(howTo(referencePlan(config)), 'wick').match(/about (\d+) cm/))[1]) * 10,
      needed = tall - 10 - 5 + (config.pole_d / 2 - 13) * 0.6 + (tall - 10 + 3) + 20;
    assert(long >= needed && long < needed + 40, `${long} mm for ${needed} mm`);
  }
});
test('someone who adds to a pole only reads what changes', () => {
  const taller = plan({ section_count: 3 });
  assert.deepEqual(ids(additions(taller, { ...taller.config, section_count: 2 })), [
    'off',
    'longer',
    'section',
    'guide',
    'moss',
    'wick',
    'tank',
    'water',
    'climb',
  ]);
  const bigger = plan({ reservoir_height: 150 });
  assert.deepEqual(ids(additions(bigger, { ...bigger.config, reservoir_height: 105 })), [
    'off',
    'wick',
    'glass',
    'tank',
    'water',
    'climb',
  ]);
});
test('every step has a scene, and in the end everything stands', () => {
  const tall = plan({ section_count: 3 });
  for (const built of [
    tall,
    plan({ reinforcement: false }),
    additions(tall, { ...tall.config, section_count: 1 }),
    additions(tall, { ...tall.config, reservoir_height: 90 }),
  ]) {
    const state = startOf(built),
      { section_count, reinforcement } = built.config;
    for (const { id } of howTo(built)) for (const { to } of ACTS[id](state, built.config)) Object.assign(state, to);
    for (const key of [
      'foot',
      'tube',
      'stones',
      'filling',
      'soil',
      'plant',
      'cap',
      'wick',
      'tank',
      'water',
      'lid',
      'climb',
    ] as const)
      assert.equal(state[key], 1, key);
    assert.equal(state.sections, section_count);
    assert.equal(state.moss, section_count);
    if (reinforcement) assert.deepEqual([state.stick, state.reach, state.guides], [1, section_count, section_count]);
  }
});
