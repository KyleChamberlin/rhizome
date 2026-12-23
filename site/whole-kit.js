// SPDX-License-Identifier: MIT
import { agentBrief, BRIEF } from './agent-brief.js';
import { listed } from './beta/printers.js';
import { PART_NAMES, plainWarnings } from './beta/words.js';
import { kitFiles } from './kit.js';
import { readMesh } from './mesh.js';
import { ORCA_PROFILES } from './orca-profiles.js';
import { orcaProject } from './orca-project.js';
import { drawPart } from './part-picture.js';
import { layPlates } from './plates.js';
import { GUIDE, LAYOUT, printGuide } from './print-guide.js';

const FERN = '#7fb069';
const rgb = (color) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));

function areaOf({ config }, profile) {
  const { bed_x, bed_y } = config;
  if (!profile) return { width: bed_x, depth: bed_y };
  const [width, depth] = [Math.min(bed_x, profile.bed[0]), Math.min(bed_y, profile.bed[1])],
    space = [(profile.bed[0] - width) / 2, (profile.bed[1] - depth) / 2];
  return { width, depth, avoid: profile.avoid?.map((edge, i) => edge - space[i % 2]) };
}

export function layOut(plan, printer) {
  const { bed_x, bed_y, bed_z } = plan.config,
    name = listed(printer)?.join() === [bed_x, bed_y, bed_z].join() ? `${printer.brand} ${printer.model}` : '',
    known = ORCA_PROFILES[name],
    profile = plan.parts.every(({ size }) => size[2] <= known?.bed[2]) ? known : undefined,
    area = areaOf(plan, known);
  return { name, profile, area, plates: layPlates(plan.parts, area) };
}

const layoutOf = ({ profile, area, plates }, meshes, color) =>
  profile && plates ? orcaProject({ meshes, plates, names: PART_NAMES, profile, area, color }) : null;
const readAll = (plan, stls) => new Map(plan.parts.map(({ id }) => [id, readMesh(stls.get(id))]));

export const layoutFile = (plan, stls, { printer, color = FERN } = {}) =>
  layoutOf(layOut(plan, printer), readAll(plan, stls), color);

export function wholeKit(plan, stls, documents, { printer, color = FERN } = {}) {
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
