#!/usr/bin/env node
//MISE description="Keep site/assets an exact mirror of cad/"
//USAGE arg "<mode>" help="check: fail on any difference; sync: rewrite the mirror from cad/" {
//USAGE   choices "check" "sync"
//USAGE }
import { readFile, writeFile } from 'node:fs/promises';
import { strToU8, unzipSync } from 'fflate';
import { type Documents, KIT_DOCUMENTS, type Meshes } from '../../site/kit.ts';
import { DEFAULT, PARTS, referencePlan } from '../../site/model.ts';
import { sure } from '../../site/typed.ts';
import { wholeKit } from '../../site/whole-kit.ts';
import { archive } from '../../site/zip-adapter.ts';

const cad = new URL('../../cad/', import.meta.url);
const assets = new URL('../../site/assets/', import.meta.url);
const zipName = 'default-kit.zip';
const same = (a: Uint8Array, b: Uint8Array) => Buffer.compare(a, b) === 0;

const meshes: Meshes = new Map();
for (const id of PARTS) meshes.set(id, new Uint8Array(await readFile(new URL(`stl/${id}.stl`, cad))));
const documents: Documents = {};
for (const name of Object.keys(KIT_DOCUMENTS)) documents[name] = await readFile(new URL(name, cad), 'utf8');

const mirror = new Map<string, Uint8Array>([...meshes].map(([id, bytes]) => [`stl/${id}.stl`, bytes]));
for (const [name, asset] of Object.entries(KIT_DOCUMENTS)) mirror.set(asset, strToU8(sure(documents[name], name)));
mirror.set('HARDWARE-README.md', await readFile(new URL('README.md', cad)));
for (const image of ['assembly.png', 'components.png'])
  mirror.set(image, await readFile(new URL(`docs/${image}`, cad)));
const kit = wholeKit(referencePlan(DEFAULT), meshes, documents);

if (process.env.usage_mode === 'sync') {
  for (const [name, bytes] of mirror) await writeFile(new URL(name, assets), bytes);
  await writeFile(new URL(zipName, assets), archive(kit));
} else {
  const stale: string[] = [];
  for (const [name, bytes] of mirror) if (!same(bytes, await readFile(new URL(name, assets)))) stale.push(name);
  const zipped = unzipSync(await readFile(new URL(zipName, assets)));
  const names = new Set([...Object.keys(kit), ...Object.keys(zipped)]);
  for (const name of names) {
    const file = kit[name],
      expected = typeof file === 'string' ? strToU8(file) : file;
    if (!expected || !zipped[name] || !same(expected, zipped[name])) stale.push(`${zipName}:${name}`);
  }
  if (stale.length) {
    console.error(`site/assets differs from cad/: ${stale.join(', ')}\nRun: mise run assets sync`);
    process.exit(1);
  }
}
