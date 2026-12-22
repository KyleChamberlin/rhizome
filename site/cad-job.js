// SPDX-License-Identifier: MIT
import { LABELS, normalize, PARTS, scadArgs } from './model.js';
import { checkBinaryStl, dropCollapsedTriangles, isClosed } from './stl.js';
export async function renderPart(create, source, config, part, onLog = () => {}) {
  if (!PARTS.includes(part)) throw Error('Unknown part');
  const diagnostics = [];
  const log = (x) => {
    const s = String(x);
    diagnostics.push(s);
    onLog(s);
  };
  const instance = await create({ noInitialRun: true, print: log, printErr: log });
  instance.FS.writeFile('/input.scad', source);
  const code = instance.callMain([
    '/input.scad',
    '--backend',
    'Manifold',
    '--export-format',
    'binstl',
    '-o',
    '/out.stl',
    ...scadArgs(normalize(config), part),
  ]);
  if ((code !== 0 && code !== undefined) || diagnostics.some((s) => /^\s*ERROR:/i.test(s)))
    throw Error(`OpenSCAD failed (${code}): ${diagnostics.slice(-6).join('\n')}`);
  const output = new Uint8Array(instance.FS.readFile('/out.stl'));
  checkBinaryStl(output);
  const bytes = dropCollapsedTriangles(output),
    metadata = checkBinaryStl(bytes);
  if (!isClosed(bytes))
    throw Error(
      `${LABELS[part]} could not be made: its surface has a hole. Change a measurement slightly and try again.`,
    );
  return { bytes, metadata };
}
