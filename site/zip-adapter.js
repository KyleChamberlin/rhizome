import { strToU8, zipSync } from 'fflate';
export function archive(files) {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, data]) => [name, typeof data === 'string' ? strToU8(data) : data]),
    ),
    { level: 3 },
  );
}
