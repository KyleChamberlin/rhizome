// SPDX-License-Identifier: MIT

import type { Mesh } from './mesh.ts';
import type { PartId, Size } from './model.ts';
import { CAD_VERSION } from './model.ts';
import { type Area, type Corner, HOW_TO_PRINT, type Plate } from './plates.ts';
import { sure } from './typed.ts';
import { archive } from './zip-adapter.ts';

export interface OrcaPreset {
  printer: string;
  process: string;
  filament: string;
  bed: Size;
  avoid?: Corner;
}

const FORMAT_VERSION = '2.3.2';
const SPACE_BETWEEN_PLATES = 1.2;
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const short = (value: number) => Number(value.toPrecision(9));
const xml = (text: string) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
const setting = (key: string, value: unknown) => `<metadata key="${key}" value="${xml(String(value))}"/>`;

const settingsOf = (id: PartId) => {
  const { walls, infill, brim, bottom } = HOW_TO_PRINT[id];
  return {
    wall_loops: walls,
    sparse_infill_density: `${infill}%`,
    enable_support: 0,
    brim_type: brim ? 'outer_only' : 'no_brim',
    ...(brim && { brim_width: brim }),
    ...(bottom && { bottom_shell_layers: bottom }),
  };
};

export function orcaProject({
  meshes,
  plates,
  names,
  profile,
  area,
  color,
}: {
  meshes: Map<PartId, Mesh>;
  plates: Plate[];
  names: Readonly<Record<PartId, string>>;
  profile: OrcaPreset;
  area: Area;
  color: string;
}) {
  const [bedWidth, bedDepth, bedHeight] = profile.bed,
    [marginX, marginY] = [(bedWidth - area.width) / 2, (bedDepth - area.depth) / 2],
    columns = Math.ceil(Math.sqrt(plates.length)),
    ids = [...new Set(plates.flatMap(({ items }) => items.map(({ id }) => id)))],
    copies = new Map(ids.map((id) => [id, 0])),
    build: string[] = [],
    layout = plates.map(({ name, items }, i) => {
      const left = (i % columns) * bedWidth * SPACE_BETWEEN_PLATES + marginX,
        front = -Math.floor(i / columns) * bedDepth * SPACE_BETWEEN_PLATES + marginY;
      const instances = items.map(({ id, x, y }) => {
        const { low, high } = sure(meshes.get(id), id),
          object = ids.indexOf(id) + 1,
          instance = sure(copies.get(id), id),
          move = [left + x - (low[0] + high[0]) / 2, front + y - (low[1] + high[1]) / 2, -low[2]].map(short);
        copies.set(id, instance + 1);
        build.push(`<item objectid="${object}" transform="1 0 0 0 1 0 0 0 1 ${move.join(' ')}" printable="1"/>`);
        return `<model_instance>${setting('object_id', object)}${setting('instance_id', instance)}${setting('identify_id', build.length)}</model_instance>`;
      });
      return `<plate>${setting('plater_id', i + 1)}${setting('plater_name', name)}${setting('locked', false)}${instances.join('')}</plate>`;
    });
  const objects = ids.map((id, i) => {
    const { points, triangles } = sure(meshes.get(id), id),
      vertices = points.map(([x, y, z]) => `<vertex x="${short(x)}" y="${short(y)}" z="${short(z)}"/>`),
      faces = Array.from({ length: triangles.length / 3 }, (_, k) => {
        const [a, b, c] = triangles.subarray(3 * k, 3 * k + 3);
        return `<triangle v1="${a}" v2="${b}" v3="${c}"/>`;
      });
    return `<object id="${i + 1}" type="model" name="${xml(names[id])}"><mesh><vertices>${vertices.join('')}</vertices><triangles>${faces.join('')}</triangles></mesh></object>`;
  });
  return archive({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    '3D/3dmodel.model': `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">Rhizome ${CAD_VERSION}</metadata><metadata name="OrcaSlicer">${FORMAT_VERSION}</metadata><metadata name="Title">Rhizome moss pole</metadata><resources>${objects.join('')}</resources><build>${build.join('')}</build></model>`,
    'Metadata/model_settings.config': `<?xml version="1.0" encoding="UTF-8"?>
<config>${ids
      .map((id, i) => {
        const own = Object.entries({ name: names[id], extruder: 1, ...settingsOf(id) }).map(([k, v]) => setting(k, v));
        return `<object id="${i + 1}">${own.join('')}<part id="${i + 1}" subtype="normal_part">${setting('name', names[id])}</part></object>`;
      })
      .join('')}${layout.join('')}</config>`,
    'Metadata/project_settings.config': json({
      version: '2.3.2.0',
      name: 'project_settings',
      from: 'project',
      printer_technology: 'FFF',
      printer_settings_id: profile.printer,
      print_settings_id: profile.process,
      filament_settings_id: [profile.filament],
      filament_colour: [color],
      filament_type: ['PETG'],
      filament_diameter: ['1.75'],
      nozzle_diameter: ['0.4'],
      printable_area: [`0x0`, `${bedWidth}x0`, `${bedWidth}x${bedDepth}`, `0x${bedDepth}`],
      printable_height: String(bedHeight),
      curr_bed_type: 'Textured PEI Plate',
      different_settings_to_system: ['', '', ''],
      inherits_group: ['', '', ''],
    }),
  });
}
