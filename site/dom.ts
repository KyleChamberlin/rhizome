// SPDX-License-Identifier: MIT
import { sure } from './typed.ts';

export const $ = (id: string) => sure(document.getElementById(id), `#${id}`);
export function the<T extends HTMLElement>(id: string, kind: new () => T): T {
  const found = $(id);
  if (found instanceof kind) return found;
  throw Error(`#${id} is not a ${kind.name}.`);
}
