// SPDX-License-Identifier: MIT
import { LABELS, normalize, stockMatch } from './model.js';
import { checkBinaryStl, matchesPlan } from './stl.js';

const inWorker = (job, signal, receive) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./cad-worker.js', import.meta.url), { type: 'module' });
    const settle = (finish, value) => {
      worker.terminate();
      finish(value);
    };
    signal.addEventListener('abort', () => settle(reject, signal.reason), { once: true });
    worker.onerror = (e) => settle(reject, Error(e.message || 'CAD worker failed to initialize'));
    worker.onmessage = ({ data }) => {
      try {
        if (data.type === 'done') settle(resolve);
        else if (data.type === 'error') settle(reject, Error(data.message));
        else receive(data);
      } catch (e) {
        settle(reject, e);
      }
    };
    worker.postMessage(job);
  });

export async function makeKit(plan, { getAsset, signal, onStart = () => {}, onPart = () => {} }) {
  const config = normalize(plan.config),
    parts = plan.parts.map((p) => ({ ...p })),
    meshes = new Map();
  const accept = (id, bytes, metadata) => {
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
