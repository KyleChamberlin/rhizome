// SPDX-License-Identifier: MIT
import type { InitOptions, OpenSCAD } from '@lofcz/openscad-wasm';
import { type Config, isPart, LABELS, normalize, type PartId, scadArgs } from './model.ts';
import { type Bytes, checkBinaryStl, dropCollapsedTriangles, isClosed, type StlFacts } from './stl.ts';

export type CreateEngine = (options: InitOptions) => Promise<OpenSCAD>;
export interface Job {
  config: Config;
  parts: PartId[];
  source: string;
}
export type JobNews =
  | { type: 'progress'; part: PartId }
  | { type: 'part'; part: PartId; bytes: Bytes; metadata: StlFacts }
  | { type: 'done' }
  | { type: 'error'; message: string };

export async function renderPart(
  create: CreateEngine,
  source: string,
  config: unknown,
  part: string,
  onLog: (line: string) => void = () => {},
) {
  if (!isPart(part)) throw Error('Unknown part');
  const diagnostics: string[] = [];
  const log = (line: string) => {
    diagnostics.push(line);
    onLog(line);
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
  const output = new Uint8Array(instance.FS.readFile('/out.stl', { encoding: 'binary' }));
  checkBinaryStl(output);
  const bytes = dropCollapsedTriangles(output),
    metadata = checkBinaryStl(bytes);
  if (!isClosed(bytes))
    throw Error(
      `${LABELS[part]} could not be made: its surface has a hole. Change a measurement slightly and try again.`,
    );
  return { bytes, metadata };
}
