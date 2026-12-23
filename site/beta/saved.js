// SPDX-License-Identifier: MIT
import { designFile, readDesign } from '../model.js';

const PLANT = 'rhizome.plant';
const POLES = 'rhizome.saved-poles';

const attempt = (action) => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const rememberPlant = (id) => attempt(() => localStorage.setItem(PLANT, id));
export const rememberedPlant = () => attempt(() => localStorage.getItem(PLANT));

const records = () => attempt(() => JSON.parse(localStorage.getItem(POLES))) ?? [];
const store = (poles) =>
  attempt(() => {
    localStorage.setItem(POLES, JSON.stringify(poles));
    return true;
  }) ?? false;
const others = (name) => records().filter((pole) => pole.name !== name);

export const savedPoles = () =>
  records().map(({ name, saved, design, look }) => ({ name, saved, look, config: attempt(() => readDesign(design)) }));
export const savePole = (name, config, look) =>
  store([{ name, saved: new Date().toISOString(), design: designFile(config), look }, ...others(name)]);
export const removePole = (name) => store(others(name));
