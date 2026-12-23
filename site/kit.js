// SPDX-License-Identifier: MIT
import { CAD_VERSION, CONNECTOR, designFile, presetFile } from './model.js';
export const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const KIT_DOCUMENTS = Object.freeze({
  'rhizome.scad': 'rhizome.scad',
  LICENSE: 'HARDWARE-LICENSE.txt',
  NOTICE: 'HARDWARE-NOTICE.txt',
});
export function kitFiles(plan, meshes, documents) {
  const files = {},
    rings = plan.parts.some(({ id }) => id.startsWith('test_'));
  for (const { id } of plan.parts) files[`stl/${id}.stl`] = meshes.get(id);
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
