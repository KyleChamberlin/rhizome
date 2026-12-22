import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT, PRESETS } from '../site/model.js';
import { blocked, clear, overlaps } from './cad-engine.mjs';

const rod = '{ translate([0,0,-200]) cylinder(d=rod_d,h=200+section_length+T); }';
const stack = {
  'anchor and base': 'translate([-anchor_x,0,0]) anchor(); translate([0,0,anchor_height]) base();',
  'base and section': 'base(); translate([0,0,base_h]) section();',
  'two sections': 'section(); translate([0,0,section_length]) section();',
  'section and reservoir': 'section(); translate([0,0,section_length]) reservoir();',
  'reservoir and lid': 'reservoir(); translate([0,0,reservoir_height+2.4]) rotate([180,0,0]) lid();',
};
const wickPassages = 'for(i=[0:drip_ports-1]) wick_passage(360*i/drip_ports);';
const dryRimOutsideBore =
  'rotate_extrude($fn=96) polygon([[male_bore,0],[R,0],[R,socket_top],[vault_r,socket_top],[male_bore,vault_z(male_bore)]]);';
const wickDrop =
  'for(i=[0:drip_ports-1]) rotate([0,0,360*i/drip_ports]) translate([wick_out_r,0,0]) cylinder(d=drip_port_d,h=socket_top,$fn=16);';

for (const [name, design] of Object.entries({
  ...PRESETS,
  'small with a rod': { ...PRESETS.small, reinforcement: true },
  'thickest rod': { ...DEFAULT, rod_d: 35.8 },
})) {
  test(`${name}: locked parts touch nowhere they should not`, async () =>
    clear(await overlaps(design, Object.values(stack))));

  test(`${name}: water leaves every wick passage inside the pole`, async () =>
    clear(
      await overlaps(design, [
        `${wickPassages} ${dryRimOutsideBore}`,
        `union() { ${wickDrop} } translate([0,0,-section_length]) section();`,
      ]),
    ));

  if (design.reinforcement)
    test(`${name}: the rod runs through, and guides rest on their ledge clear of the next part`, async () => {
      const guide = 'translate([0,0,section_length+T-guide_seat_depth]) rod_guide();';
      clear(
        await overlaps(design, [
          `section(); ${rod}`,
          `rod_guide(); ${rod}`,
          `base(); ${rod}`,
          `section(); ${guide}`,
          `${guide} translate([0,0,section_length]) reservoir();`,
          `${rod} translate([0,0,section_length]) reservoir();`,
          `${rod} translate([0,0,section_length]) union() { ${wickDrop} }`,
        ]),
      );
      blocked(await overlaps(design, [`section(); translate([0,0,-0.2]) ${guide}`]), 'the ledge carries the guide');
    });
}

test('a closed back stays at the back all the way up', async () => {
  const design = { ...PRESETS.large, closed_back_deg: 90 };
  const window = (turn) =>
    `section(); rotate([0,0,${turn}]) translate([R-6,-0.5,body_z0+body_h/rows/2-0.5]) cube([8,1,1]);`;
  const [back, front] = await overlaps(design, [window(0), window(180)]);
  assert(back > 0, 'solid behind');
  assert.equal(front, 0, 'open in front');
});
