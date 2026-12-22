// SPDX-License-Identifier: MIT
import { CAD_VERSION, designFile, presetFile } from './model.js';
export const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
// Hardware documents shipped in every kit: archive name -> name under assets/.
export const KIT_DOCUMENTS = Object.freeze({
  'rhizome.scad': 'rhizome.scad',
  'README.md': 'HARDWARE-README.md',
  LICENSE: 'HARDWARE-LICENSE.txt',
  NOTICE: 'HARDWARE-NOTICE.txt',
});
export function kitFiles(plan, meshes, documents) {
  const files = {};
  for (const { id } of plan.parts) files[`stl/${id}.stl`] = meshes.get(id);
  return {
    ...files,
    ...documents,
    'design.json': json(designFile(plan.config)),
    'rhizome.json': json(presetFile(plan.config)),
    'print-manifest.json': json({
      cad_version: CAD_VERSION,
      units: 'mm',
      parts: plan.parts.map(({ id, qty, size }) => ({ file: `stl/${id}.stl`, qty, size })),
      note: 'Print fit coupons first; physical testing required. Do not mix connector families.',
    }),
  };
}
