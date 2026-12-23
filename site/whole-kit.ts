// SPDX-License-Identifier: MIT
import { agentBrief, BRIEF } from './agent-brief.ts';
import { listed, type Printer } from './beta/printers.ts';
import { PART_NAMES, plainWarnings } from './beta/words.ts';
import { type Documents, type Files, kitFiles, type Meshes } from './kit.ts';
import { type Mesh, readMesh } from './mesh.ts';
import type { PartId, Plan } from './model.ts';
import { ORCA_PROFILES } from './orca-profiles.ts';
import { type OrcaPreset, orcaProject } from './orca-project.ts';
import { drawPart, type Rgb } from './part-picture.ts';
import { type Area, layPlates, type Plate } from './plates.ts';
import { GUIDE, LAYOUT, printGuide } from './print-guide.ts';
import { sure } from './typed.ts';

const FERN = '#7fb069';
const rgb = (color: string): Rgb => {
  const channel = (at: number) => Number.parseInt(color.slice(at, at + 2), 16);
  return [channel(1), channel(3), channel(5)];
};

function areaOf({ config }: Plan, profile: OrcaPreset | undefined): Area {
  const { bed_x, bed_y } = config;
  if (!profile) return { width: bed_x, depth: bed_y };
  const [width, depth] = [Math.min(bed_x, profile.bed[0]), Math.min(bed_y, profile.bed[1])],
    [sideX, sideY] = [(profile.bed[0] - width) / 2, (profile.bed[1] - depth) / 2],
    { avoid } = profile;
  return { width, depth, avoid: avoid && [avoid[0] - sideX, avoid[1] - sideY, avoid[2] - sideX, avoid[3] - sideY] };
}

export function layOut(plan: Plan, printer: Printer | null | undefined) {
  const { bed_x, bed_y, bed_z } = plan.config,
    name =
      printer && listed(printer)?.join() === [bed_x, bed_y, bed_z].join() ? `${printer.brand} ${printer.model}` : '',
    known = ORCA_PROFILES[name],
    profile = known && plan.parts.every(({ size }) => size[2] <= known.bed[2]) ? known : undefined,
    area = areaOf(plan, known);
  return { name, profile, area, plates: layPlates(plan.parts, area) };
}

export type Kit = Files & { [GUIDE]: string; [BRIEF]: string; [LAYOUT]?: Uint8Array<ArrayBuffer> };
interface Printing {
  printer?: Printer | null | undefined;
  color?: string;
}
interface Laid {
  profile: OrcaPreset | undefined;
  area: Area;
  plates: Plate[] | null;
}

const layoutOf = ({ profile, area, plates }: Laid, meshes: Map<PartId, Mesh>, color: string) =>
  profile && plates ? orcaProject({ meshes, plates, names: PART_NAMES, profile, area, color }) : null;
const readAll = (plan: Plan, stls: Meshes) =>
  new Map(plan.parts.map(({ id }) => [id, readMesh(sure(stls.get(id), id))]));

export const layoutFile = (plan: Plan, stls: Meshes, { printer, color = FERN }: Printing = {}) =>
  layoutOf(layOut(plan, printer), readAll(plan, stls), color);

export type WholeKit = typeof wholeKit;
export function wholeKit(
  plan: Plan,
  stls: Meshes,
  documents: Documents,
  { printer, color = FERN }: Printing = {},
): Kit {
  const laid = layOut(plan, printer),
    meshes = readAll(plan, stls),
    layout = layoutOf(laid, meshes, color),
    { plates, area, name } = laid,
    facts = {
      plan,
      plates,
      area,
      names: PART_NAMES,
      printer: name,
      hasLayout: Boolean(layout),
      notes: plainWarnings(plan),
    },
    pictures = new Map([...meshes].map(([id, mesh]) => [id, drawPart(mesh, rgb(color))]));
  return {
    [GUIDE]: printGuide({ ...facts, pictures }),
    [BRIEF]: agentBrief(facts),
    ...(layout && { [LAYOUT]: layout }),
    ...kitFiles(plan, stls, documents),
  };
}
