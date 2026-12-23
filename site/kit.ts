// SPDX-License-Identifier: MIT
import { CAD_VERSION, CONNECTOR, designFile, type PartId, type Plan, presetFile } from './model.ts';
import type { Bytes } from './stl.ts';
import { sure } from './typed.ts';

export type Meshes = Map<PartId, Bytes>;
export type Documents = Record<string, string>;
export type Files = Record<string, Uint8Array | string>;

export const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
export const KIT_DOCUMENTS = Object.freeze({
  'rhizome.scad': 'rhizome.scad',
  LICENSE: 'HARDWARE-LICENSE.txt',
  NOTICE: 'HARDWARE-NOTICE.txt',
});
export function kitFiles(plan: Plan, meshes: Meshes, documents: Documents): Files {
  const files: Files = {},
    rings = plan.parts.some(({ id }) => id.startsWith('test_'));
  for (const { id } of plan.parts) files[`stl/${id}.stl`] = sure(meshes.get(id), id);
  return {
    ...files,
    ...documents,
    'design.json': json(designFile(plan.config)),
    'rhizome.json': json(presetFile(plan.config)),
    'print-manifest.json': json({
      cad_version: CAD_VERSION,
      connector: { version: CONNECTOR, pole_d: plan.config.pole_d },
      units: 'mm',
      parts: plan.parts.map(({ id, qty, size }) => ({ file: `stl/${id}.stl`, qty, size })),
      note: `${rings ? 'Print fit coupons first; physical' : 'Physical'} testing required. Parts fit only the same connector version and pole diameter, never the older screw-thread parts.`,
    }),
  };
}
