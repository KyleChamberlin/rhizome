// SPDX-License-Identifier: MIT
import type { Job, JobNews } from './cad-job.ts';
import type { Meshes } from './kit.ts';
import { LABELS, normalize, type PartId, type Plan, stockMatch } from './model.ts';
import { type Bytes, checkBinaryStl, matchesPlan, type StlFacts } from './stl.ts';

type MidwayNews = Exclude<JobNews, { type: 'done' | 'error' }>;
export type GetAsset = (name: string, signal?: AbortSignal) => Promise<Response>;
export interface KitWatch {
  getAsset: GetAsset;
  signal: AbortSignal;
  onStart?: (id: PartId) => void;
  onPart?: (id: PartId, bytes: Bytes, done: number) => void;
}

const inWorker = (job: Job, signal: AbortSignal, receive: (news: MidwayNews) => void) =>
  new Promise<void>((resolve, reject) => {
    const worker = new Worker(new URL('./cad-worker.ts', import.meta.url), { type: 'module' });
    const stop = (error: unknown) => {
      worker.terminate();
      reject(error);
    };
    signal.addEventListener('abort', () => stop(signal.reason), { once: true });
    worker.onerror = (e) => stop(Error(e.message || 'CAD worker failed to initialize'));
    worker.onmessage = ({ data }: MessageEvent<JobNews>) => {
      try {
        if (data.type === 'done') {
          worker.terminate();
          resolve();
        } else if (data.type === 'error') stop(Error(data.message));
        else receive(data);
      } catch (e) {
        stop(e);
      }
    };
    worker.postMessage(job);
  });

export async function makeKit(plan: Plan, { getAsset, signal, onStart = () => {}, onPart = () => {} }: KitWatch) {
  const config = normalize(plan.config),
    parts = plan.parts.map((p) => ({ ...p })),
    meshes: Meshes = new Map();
  const accept = (id: PartId, bytes: Bytes, metadata?: StlFacts) => {
    const part = parts.find((p) => p.id === id);
    if (!part || meshes.has(id)) throw Error('Unexpected or duplicate STL from generator');
    const { size } = metadata || checkBinaryStl(bytes);
    if (!matchesPlan(size, part.size))
      throw Error(`${LABELS[id]} dimensions differ from plan: ${size.map((x) => x.toFixed(2)).join(' × ')} mm.`);
    meshes.set(id, bytes);
    onPart(id, bytes, meshes.size);
  };
  if (stockMatch(config))
    for (const { id } of parts) {
      onStart(id);
      const response = await getAsset(`stl/${id}.stl`, signal);
      const bytes = new Uint8Array(await response.arrayBuffer());
      signal.throwIfAborted();
      accept(id, bytes);
    }
  else {
    const source = await (await getAsset('rhizome.scad', signal)).text();
    signal.throwIfAborted();
    await inWorker({ config, parts: parts.map((p) => p.id), source }, signal, (data) => {
      if (data.type === 'progress') onStart(data.part);
      else accept(data.part, data.bytes, data.metadata);
    });
  }
  if (meshes.size !== parts.length) throw Error('Incomplete part family');
  return meshes;
}
