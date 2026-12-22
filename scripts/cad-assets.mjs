// Keep site/assets an exact mirror of cad/.
//   node scripts/cad-assets.mjs check   fail on any difference
//   node scripts/cad-assets.mjs sync    rewrite the mirror from cad/
import { readFile, writeFile } from 'node:fs/promises';
import { strToU8, unzipSync } from 'fflate';
import { KIT_DOCUMENTS, kitFiles } from '../site/kit.js';
import { DEFAULT, PARTS, referencePlan } from '../site/model.js';
import { archive } from '../site/zip-adapter.js';

const cad = new URL('../cad/', import.meta.url);
const assets = new URL('../site/assets/', import.meta.url);
const zipName = 'default-kit.zip';
const same = (a, b) => Buffer.compare(a, b) === 0;

const meshes = new Map();
for (const id of PARTS) meshes.set(id, new Uint8Array(await readFile(new URL(`stl/${id}.stl`, cad))));
const documents = {};
for (const name of Object.keys(KIT_DOCUMENTS)) documents[name] = await readFile(new URL(name, cad), 'utf8');

const mirror = new Map([...meshes].map(([id, bytes]) => [`stl/${id}.stl`, bytes]));
for (const [name, asset] of Object.entries(KIT_DOCUMENTS)) mirror.set(asset, strToU8(documents[name]));
for (const image of ['assembly.png', 'components.png'])
  mirror.set(image, await readFile(new URL(`docs/${image}`, cad)));
const kit = kitFiles(referencePlan(DEFAULT), meshes, documents);

const mode = process.argv[2];
if (mode === 'sync') {
  for (const [name, bytes] of mirror) await writeFile(new URL(name, assets), bytes);
  await writeFile(new URL(zipName, assets), archive(kit));
} else if (mode === 'check') {
  const stale = [];
  for (const [name, bytes] of mirror) if (!same(bytes, await readFile(new URL(name, assets)))) stale.push(name);
  const zipped = unzipSync(await readFile(new URL(zipName, assets)));
  const names = new Set([...Object.keys(kit), ...Object.keys(zipped)]);
  for (const name of names) {
    const expected = typeof kit[name] === 'string' ? strToU8(kit[name]) : kit[name];
    if (!expected || !zipped[name] || !same(expected, zipped[name])) stale.push(`${zipName}:${name}`);
  }
  if (stale.length) {
    console.error(`site/assets differs from cad/: ${stale.join(', ')}\nRun: mise run assets:sync`);
    process.exit(1);
  }
} else {
  console.error('Usage: cad-assets.mjs check|sync');
  process.exit(2);
}
