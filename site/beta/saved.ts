// SPDX-License-Identifier: MIT
import { type Config, designFile, isSameStack, readDesign } from '../model.ts';
import { type Fields, isFields, isList, sure } from '../typed.ts';
import { type Printer, readPrinter } from './printers.ts';

export interface Look {
  plant: string;
  opening: number;
  filament: string;
  glaze: number;
}
export interface Shown {
  plant: boolean;
  pot: boolean;
  soil: boolean;
}
export interface PrintedPole {
  name: string;
  config: Config;
}
export interface SavedPole {
  name: string;
  saved: string;
  look: Look | null;
  config: Config | null;
  growable: boolean;
}
export interface Last {
  config: Config;
  look: Look | null;
  shown: Shown;
  adding: PrintedPole | null;
}

const PLANT = 'rhizome.plant';
const PRINTER = 'rhizome.printer';
const POLES = 'rhizome.saved-poles';
const LAST = 'rhizome.last-design';
const CRASHED = 'rhizome.crashed-graphics';
const A_DAY_MS = 24 * 60 * 60 * 1000;

const attempt = <T>(action: () => T) => {
  try {
    return action();
  } catch {
    return null;
  }
};
const read = (key: string) => attempt(() => JSON.parse(sure(localStorage.getItem(key))));
const readLook = (kept: unknown): Look | null => {
  if (!isFields(kept)) return null;
  const { plant, opening, filament, glaze } = kept;
  if (typeof plant !== 'string' || typeof filament !== 'string') return null;
  if (typeof opening !== 'number' || typeof glaze !== 'number') return null;
  return { plant, opening, filament, glaze };
};
const readShown = (kept: unknown): Shown => {
  const { plant, pot, soil } = isFields(kept) ? kept : {};
  return { plant: plant !== false, pot: pot !== false, soil: soil !== false };
};

export const rememberCrash = (card: string) =>
  attempt(() => localStorage.setItem(CRASHED, JSON.stringify({ card, at: Date.now() })));
export const crashedLately = (card: string) => {
  const kept: unknown = read(CRASHED);
  return isFields(kept) && kept.card === card && typeof kept.at === 'number' && Date.now() - kept.at < A_DAY_MS;
};
export const rememberPlant = (id: string) => attempt(() => localStorage.setItem(PLANT, id));
export const rememberedPlant = () => attempt(() => localStorage.getItem(PLANT));

export const rememberPrinter = (printer: Printer) =>
  attempt(() => localStorage.setItem(PRINTER, JSON.stringify(printer)));
export const rememberedPrinter = () => readPrinter(read(PRINTER));

type Pole = Fields & { name: string };
const isPole = (kept: unknown): kept is Pole => isFields(kept) && typeof kept.name === 'string';
const records = () => {
  const kept = read(POLES);
  return isList(kept) ? kept.filter(isPole) : [];
};
const store = (poles: Pole[]) =>
  attempt(() => {
    localStorage.setItem(POLES, JSON.stringify(poles));
    return true;
  }) ?? false;
const others = (name: string) => records().filter((pole) => pole.name !== name);

export const savedPoles = (): SavedPole[] =>
  records().map(({ name, saved, design, look }) => ({
    name,
    saved: String(saved),
    look: readLook(look),
    config: attempt(() => readDesign(design)),
    growable: isSameStack(design),
  }));
export const savePole = (name: string, config: Config, look: Look) =>
  store([{ name, saved: new Date().toISOString(), design: designFile(config), look }, ...others(name)]);
export const removePole = (name: string) => store(others(name));

export const keepLast = ({ config, look, shown, adding = null }: Omit<Last, 'adding'> & Partial<Last>) =>
  attempt(() =>
    localStorage.setItem(
      LAST,
      JSON.stringify({
        design: designFile(config),
        look,
        shown,
        adding: adding && { name: adding.name, design: designFile(adding.config) },
      }),
    ),
  );
export const lastDesign = (): Last | null =>
  attempt(() => {
    const kept = read(LAST);
    if (!isFields(kept)) return null;
    const { design, look, shown, adding } = kept;
    return {
      config: readDesign(design),
      look: readLook(look),
      shown: readShown(shown),
      adding:
        isPole(adding) && isSameStack(adding.design) ? { name: adding.name, config: readDesign(adding.design) } : null,
    };
  });
export const forgetLast = () => attempt(() => localStorage.removeItem(LAST));
