// SPDX-License-Identifier: MIT
import { DEFAULT } from '../model.js';

export const OTHER = 'other';
export const PRINTERS = Object.freeze({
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
export const ASSUMED = Object.freeze([DEFAULT.bed_x, DEFAULT.bed_y, DEFAULT.bed_z]);

export const listed = (printer) => PRINTERS[printer?.brand]?.[printer.model];
export const sizeOf = (printer) => listed(printer) ?? printer?.size;
export const plateOf = ({ config }) => [config.bed_x, config.bed_y, config.bed_z];
export const sameSize = (a, b) => a?.join() === b?.join();
export const measured = (values) => values.map((value) => Math.min(500, Math.max(60, Math.round(value))));
export const readPrinter = (kept) => {
  if (listed(kept)) return { brand: kept.brand, model: kept.model };
  const { brand, size } = kept ?? {};
  if (!Array.isArray(size) || size.length !== 3 || !size.every(Number.isFinite)) return null;
  return { brand: PRINTERS[brand] ? brand : OTHER, model: OTHER, size: measured(size) };
};
