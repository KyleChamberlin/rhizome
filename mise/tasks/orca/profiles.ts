#!/usr/bin/env node
//MISE description="Read the names of the printer, process and PETG presets from the official OrcaSlicer releases"
//USAGE arg "<versions>" var=#true help="Release tags, oldest first; a name has to exist in all of them"
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRINTERS } from '../../../site/beta/printers.ts';
import type { OrcaPreset } from '../../../site/orca-project.ts';
import type { Corner } from '../../../site/plates.ts';
import { type Fields, isFields, isList, sure } from '../../../site/typed.ts';

const FOLDERS: Readonly<Record<string, string>> = { 'Bambu Lab': 'BBL' };
const MODELS: Readonly<Record<string, string>> = {
  'CORE One+': 'Prusa CORE One',
  'CORE One L+': 'Prusa CORE One L',
  'MINI+': 'Prusa MINI',
};
const LIBRARY = 'OrcaFilamentLibrary';
const FALLBACK = 'Generic PETG @System';
const versions = sure(process.env.usage_versions, 'usage_versions').split(' ');
const target = new URL('../../../site/orca-profiles.ts', import.meta.url);

type Preset = Fields & { name: string; type: string };
interface Vendor {
  machines: Preset[];
  processes: Preset[];
  filaments: Preset[];
}

const isPreset = (value: unknown): value is Preset =>
  isFields(value) &&
  typeof value.name === 'string' &&
  typeof value.type === 'string' &&
  Boolean(value.name && value.type);
function text(value: unknown) {
  if (typeof value === 'string') return value;
  throw Error(`A preset has ${JSON.stringify(value)} where a text belongs.`);
}
function list(value: unknown) {
  if (typeof value === 'string') return value.split(',');
  const items = value ?? [];
  if (isList(items)) return items.map(text);
  throw Error(`A preset has ${JSON.stringify(value)} where a list belongs.`);
}
const corners = (value: unknown) => list(value).map((corner) => corner.split('x').map(Number));

async function readVendor(root: string, vendor: string): Promise<Vendor> {
  const presets = new Map<string, Preset>();
  for (const entry of await readdir(join(root, vendor), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const preset = JSON.parse(await readFile(join(entry.parentPath, entry.name), 'utf8'));
    if (isPreset(preset)) presets.set(`${preset.type}/${preset.name}`, preset);
  }
  const whole = (own: Preset): Preset => {
    const parent = presets.get(`${own.type}/${own.inherits}`);
    return parent ? { ...whole(parent), ...own } : own;
  };
  const offered = (type: string) =>
    [...presets.values()].filter((p) => p.type === type && p.instantiation === 'true').map(whole);
  return { machines: offered('machine'), processes: offered('process'), filaments: offered('filament') };
}

function choices({ machines, processes, filaments }: Vendor, library: Vendor, model: string) {
  const machine = machines.find((m) => m.printer_model === model && list(m.nozzle_diameter).join() === '0.4');
  if (!machine) return null;
  const suits = (preset: Preset) => {
    const { compatible_printers: named, compatible_printers_condition: condition } = preset;
    if (list(named).length) return list(named).includes(machine.name);
    return Boolean(condition) && conditionHolds(text(condition), machine);
  };
  return {
    machine,
    process: processes.filter((p) => suits(p) && Number(p.layer_height) === 0.2).map((p) => p.name),
    filament: [...filaments.filter(suits), ...library.filaments.filter((f) => f.name === FALLBACK)]
      .filter((f) => list(f.filament_type).join() === 'PETG' && /generic petg( @|$)/i.test(f.name))
      .map((f) => f.name),
  };
}
function conditionHolds(condition: string, machine: Preset) {
  return condition.split(/\s+and\s+/).every((part) => {
    const model = part.match(/^printer_model\s*==\s*"(.+)"$/),
      nozzle = part.match(/^nozzle_diameter\[0\]\s*==\s*([\d.]+)$/),
      notes = part.match(/^printer_notes\s*([=!])~\s*\/(.+)\/$/);
    if (model) return model[1] === machine.printer_model;
    if (nozzle) return Number(nozzle[1]) === 0.4;
    if (notes) return new RegExp(sure(notes[2]), 's').test(String(machine.printer_notes ?? '')) === (notes[1] === '=');
    return false;
  });
}

const folder = await mkdtemp(join(tmpdir(), 'orca-'));
try {
  const releases: Map<string, Vendor>[] = [];
  for (const version of versions) {
    const at = join(folder, version),
      git = (...args: string[]) => execFileSync('git', args, { stdio: ['ignore', 'ignore', 'inherit'] });
    git(
      ...['clone', '--quiet', '--depth', '1', '--branch', version, '--filter=blob:none', '--sparse'],
      ...['-c', 'advice.detachedHead=false', 'https://github.com/OrcaSlicer/OrcaSlicer', at],
    );
    git('-C', at, 'sparse-checkout', 'set', 'resources/profiles');
    const root = join(at, 'resources/profiles'),
      vendors = new Map();
    for (const vendor of [LIBRARY, ...Object.keys(PRINTERS).map((brand) => FOLDERS[brand] ?? brand)])
      vendors.set(vendor, await readVendor(root, vendor));
    releases.push(vendors);
  }
  const found: Record<string, OrcaPreset> = {},
    missing: string[] = [];
  for (const [brand, models] of Object.entries(PRINTERS))
    for (const model of Object.keys(models)) {
      const each = releases.map((vendors) =>
          choices(
            sure(vendors.get(FOLDERS[brand] ?? brand), brand),
            sure(vendors.get(LIBRARY), LIBRARY),
            MODELS[model] ?? `${brand} ${model}`,
          ),
        ),
        newest = each.at(-1),
        shared = (kind: 'process' | 'filament') =>
          newest?.[kind].filter((name) => each.every((one) => one?.[kind].includes(name))) ?? [],
        preferred = newest?.machine.default_print_profile,
        processes = shared('process'),
        process =
          processes.find((name) => name === preferred) ??
          processes.find((name) => /standard/i.test(name)) ??
          processes.find((name) => /structural|quality/i.test(name)) ??
          processes[0],
        filament = shared('filament')[0];
      if (!newest || !process || !filament || each.some((one) => one?.machine.name !== newest.machine.name)) {
        missing.push(`${brand} ${model}: process ${process}, filament ${filament}, printer ${newest?.machine.name}`);
        continue;
      }
      const { name, printable_area, printable_height, bed_exclude_area } = newest.machine,
        bed = corners(printable_area),
        blocked = corners(bed_exclude_area).filter((corner) => corner.length === 2),
        along = (points: number[][], axis: 0 | 1) => points.map((point) => sure(point[axis], 'A corner')),
        xs = along(blocked, 0),
        ys = along(blocked, 1),
        box: Corner | null =
          blocked.length === 4 ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
      found[`${brand} ${model}`] = {
        printer: name,
        process,
        filament,
        bed: [Math.max(...along(bed, 0)), Math.max(...along(bed, 1)), Number(printable_height)],
        ...(box && { avoid: box }),
      };
    }
  const output = `// SPDX-License-Identifier: MIT
import type { OrcaPreset } from './orca-project.ts';

export const ORCA_VERSIONS = ${JSON.stringify(versions)};
export const ORCA_PROFILES = Object.freeze<Record<string, OrcaPreset>>(${JSON.stringify(found, null, 2)});
`;
  await writeFile(target, output);
  execFileSync('biome', ['check', '--write', target.pathname], { stdio: 'inherit' });
  console.log(`${Object.keys(found).length} printers`);
  if (missing.length) console.log(`Not in every version:\n${missing.join('\n')}`);
} finally {
  await rm(folder, { recursive: true, force: true });
}
