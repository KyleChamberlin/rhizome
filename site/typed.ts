// SPDX-License-Identifier: MIT
export type Fields = Record<string, unknown>;

export const keysOf = <T extends object>(item: T) => Object.keys(item) as (keyof T & string)[];
export const entriesOf = <K extends string, V>(item: Partial<Record<K, V>>) => Object.entries(item) as [K, V][];
export const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const isList = (value: unknown): value is unknown[] => Array.isArray(value);
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
export function sure<T>(value: T | null | undefined, what = 'A value'): T {
  if (value === null || value === undefined) throw Error(`${what} is missing.`);
  return value;
}
