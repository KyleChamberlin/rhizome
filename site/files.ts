// SPDX-License-Identifier: MIT
import { type Documents, KIT_DOCUMENTS } from './kit.ts';

export function download(name: string, content: BlobPart, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function getAsset(name: string, signal?: AbortSignal) {
  const response = await fetch(new URL(`./assets/${name}`, document.baseURI), signal ? { signal } : {});
  if (!response.ok) throw Error(`${name}: HTTP ${response.status}`);
  return response;
}
export async function kitDocuments() {
  const documents: Documents = {};
  for (const [name, from] of Object.entries(KIT_DOCUMENTS)) documents[name] = await (await getAsset(from)).text();
  return documents;
}
