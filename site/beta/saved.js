// SPDX-License-Identifier: MIT
import { designFile, readDesign } from '../model.js';
import { readPrinter } from './printers.js';

const PLANT = 'rhizome.plant';
const PRINTER = 'rhizome.printer';
const POLES = 'rhizome.saved-poles';
const LAST = 'rhizome.last-design';

const attempt = (action) => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const rememberPlant = (id) => attempt(() => localStorage.setItem(PLANT, id));
export const rememberedPlant = () => attempt(() => localStorage.getItem(PLANT));

export const rememberPrinter = (printer) => attempt(() => localStorage.setItem(PRINTER, JSON.stringify(printer)));
export const rememberedPrinter = () => attempt(() => readPrinter(JSON.parse(localStorage.getItem(PRINTER))));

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

export const keepLast = ({ config, look, shown, adding }) =>
  attempt(() =>
    localStorage.setItem(
      LAST,
      JSON.stringify({
        design: designFile(config),
        look,
        shown,
        adding: adding ? { name: adding.name, design: designFile(adding.config) } : null,
      }),
    ),
  );
export const lastDesign = () =>
  attempt(() => {
    const { design, look, shown, adding } = JSON.parse(localStorage.getItem(LAST));
    return {
      config: readDesign(design),
      look,
      shown,
      adding: adding && { name: adding.name, config: readDesign(adding.design) },
    };
  });
export const forgetLast = () => attempt(() => localStorage.removeItem(LAST));
