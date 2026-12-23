// SPDX-License-Identifier: MIT
import { DEFAULT, type Size } from '../model.ts';
import { isFields, isList } from '../typed.ts';
import type { Shape } from './shape.ts';

export interface Printer {
  brand: string;
  model: string;
  size?: Size;
}

export const OTHER = 'other';
export const PRINTERS: Readonly<Record<string, Record<string, Size>>> = Object.freeze({
  Anycubic: { 'Kobra 3': [250, 250, 260], 'Kobra 3 Max': [420, 420, 500], 'Kobra S1': [250, 250, 250] },
  'Bambu Lab': {
    A1: [256, 256, 256],
    'A1 mini': [180, 180, 180],
    H2D: [300, 320, 320],
    H2S: [340, 320, 340],
    P1P: [256, 256, 256],
    P1S: [256, 256, 256],
    P2S: [256, 256, 256],
    'X1 Carbon': [256, 256, 256],
  },
  Creality: {
    'Ender-3': [220, 220, 250],
    'Ender-3 Pro': [220, 220, 250],
    'Ender-3 V2': [220, 220, 250],
    'Ender-3 V3': [220, 220, 250],
    'Ender-3 V3 KE': [220, 220, 240],
    'Ender-3 V3 Plus': [300, 300, 330],
    'Ender-3 V3 SE': [220, 220, 250],
    'Ender-3 V4': [220, 220, 235],
    'Ender-5 Max': [400, 400, 400],
    K1: [220, 220, 250],
    K1C: [220, 220, 250],
    'K1 Max': [300, 300, 300],
    K2: [260, 260, 260],
    'K2 Plus': [350, 350, 350],
    'K2 Pro': [300, 300, 300],
  },
  Elegoo: {
    'Centauri 2': [256, 256, 256],
    'Centauri Carbon': [256, 256, 256],
    'Centauri Carbon 2': [256, 256, 256],
    'Neptune 3 Plus': [320, 320, 400],
    'Neptune 3 Pro': [225, 225, 280],
    'Neptune 4': [225, 225, 265],
    'Neptune 4 Pro': [225, 225, 265],
    'Neptune 4 Plus': [320, 320, 385],
    'Neptune 4 Max': [420, 420, 480],
  },
  Prusa: {
    'CORE One+': [250, 220, 270],
    'CORE One L+': [300, 300, 330],
    'MINI+': [180, 180, 180],
    MK4S: [250, 210, 220],
    XL: [360, 360, 360],
  },
});
export const ASSUMED: Readonly<Size> = Object.freeze<Size>([DEFAULT.bed_x, DEFAULT.bed_y, DEFAULT.bed_z]);

export const listed = (printer: Printer | null) => (printer ? PRINTERS[printer.brand]?.[printer.model] : undefined);
export const sizeOf = (printer: Printer | null) => listed(printer) ?? printer?.size;
export const plateOf = ({ config }: Shape): Size => [config.bed_x, config.bed_y, config.bed_z];
export const sameSize = (a: Readonly<Size> | undefined, b: Readonly<Size> | undefined) => a?.join() === b?.join();
const within = (value: number) => Math.min(500, Math.max(60, Math.round(value)));
export const measured = ([x, y, z]: Size): Size => [within(x), within(y), within(z)];
const readSize = (size: unknown): Size | null => {
  if (!isList(size) || size.length !== 3) return null;
  const [x, y, z] = size;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return null;
  return [x, y, z].every(Number.isFinite) ? [x, y, z] : null;
};
export const readPrinter = (kept: unknown): Printer | null => {
  if (!isFields(kept)) return null;
  const { brand, model } = kept,
    known = typeof brand === 'string' && PRINTERS[brand] ? brand : OTHER;
  if (typeof model === 'string' && PRINTERS[known]?.[model]) return { brand: known, model };
  const size = readSize(kept.size);
  return size && { brand: known, model: OTHER, size: measured(size) };
};
