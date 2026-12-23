import { strToU8, zipSync } from 'fflate';
import type { Files } from './kit.ts';

export const archive = (files: Files) =>
  zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, data]) => [name, typeof data === 'string' ? strToU8(data) : data]),
    ),
    { level: 3 },
  );
