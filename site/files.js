// SPDX-License-Identifier: MIT
import { KIT_DOCUMENTS } from './kit.js';

export function download(name, content, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function getAsset(name, signal) {
  const response = await fetch(new URL(`./assets/${name}`, document.baseURI), { signal });
  if (!response.ok) throw Error(`${name}: HTTP ${response.status}`);
  return response;
}
export async function kitDocuments() {
  const documents = {};
  for (const [name, from] of Object.entries(KIT_DOCUMENTS)) documents[name] = await (await getAsset(from)).text();
  return documents;
}
