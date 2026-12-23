// SPDX-License-Identifier: MIT
import { json } from './kit.ts';
import { type Config, designFile, readDesign } from './model.ts';
import { sure } from './typed.ts';

const CHOICE = 'rhizome.experience';
const CLOSED = 'rhizome.invitation-closed';
const DESIGN = 'rhizome.carried-design';
const NOTE = 'rhizome.note';
const PAGES = { classic: './', beta: './beta.html' };

const attempt = <T>(action: () => T) => {
  try {
    return action();
  } catch {
    return null;
  }
};
const take = (key: string) =>
  attempt(() => {
    const value = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return value;
  });

export const prefersBeta = () => attempt(() => localStorage.getItem(CHOICE)) === 'beta';
export const invitationClosed = () => attempt(() => localStorage.getItem(CLOSED)) === 'yes';
export const closeInvitation = () => attempt(() => localStorage.setItem(CLOSED, 'yes'));
export const takeNote = () => take(NOTE) ?? '';
export const takeDesign = () => attempt(() => readDesign(JSON.parse(sure(take(DESIGN)))));

export function switchTo(
  experience: keyof typeof PAGES,
  { config, note }: { config?: Config | null | undefined; note?: string } = {},
) {
  attempt(() => localStorage.setItem(CHOICE, experience));
  attempt(() => {
    if (config) sessionStorage.setItem(DESIGN, json(designFile(config)));
    if (note) sessionStorage.setItem(NOTE, note);
  });
  location.assign(PAGES[experience]);
}
