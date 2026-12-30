import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT, PRESETS } from '../site/model.ts';
import { blocked, clear, overlaps } from './cad-engine.ts';

const turnedOver = (height: string, part: string) => `translate([0,0,${height}]) rotate([180,0,0]) ${part}();`;
const standing = turnedOver('section_length', 'section');
const guide = turnedOver('guide_rest', 'rod_guide');
const tank = 'translate([0,0,section_length-T]) reservoir();';
const rod = '{ translate([0,0,-200]) cylinder(d=rod_d,h=200+section_length-1); }';
const stack = {
  'anchor and base': `translate([-anchor_x,0,0]) anchor(); ${turnedOver('soil_height', 'base')}`,
  'base and section': `${turnedOver('0', 'base')} ${standing}`,
  'two sections': `${turnedOver('0', 'section')} ${standing}`,
  'section and reservoir': `${standing} ${tank}`,
  'reservoir and lid': `reservoir(); ${turnedOver('reservoir_top+2.4', 'lid')}`,
};
const water =
  'polygon([[chimney_r,trough_z+(cone_r-chimney_r)/vault_slope],[cone_r,trough_z],[res_inner,trough_z],[res_inner,chimney_top-1],[chimney_r,chimney_top-1]]);';
const aroundWater = `rotate_extrude($fn=round_facets) difference() { intersection() { offset(delta=1.7) ${water} square([R,chimney_top-1.5]); } offset(delta=0.05) ${water} }`;
const wick = 'translate([0,0,T-0.9]) cylinder(r=chimney_r-chimney_wall-0.1,h=reservoir_height+T,$fn=24);';

for (const [name, design] of Object.entries({
  ...PRESETS,
  'small with a rod': { ...PRESETS.small, reinforcement: true },
  'thickest rod': { ...DEFAULT, rod_d: 35.8 },
  'in the middle': { ...DEFAULT, anchor_bias: 0 },
})) {
  test(`${name}: locked parts touch nowhere they should not`, async () =>
    clear(await overlaps({ ...design, lock_squeeze: -0.02 }, Object.values(stack))));

  test(`${name}: the tank holds its water, and only a wick over the chimney lets it out`, async () => {
    clear(
      await overlaps(design, [
        `reservoir(); rotate_extrude($fn=round_facets) offset(delta=-0.05) ${water}`,
        `difference() { ${aroundWater} reservoir(); } cube(4*R+2*reservoir_top,center=true);`,
        `reservoir(); ${wick}`,
        `translate([0,0,T-section_length]) { ${standing} } ${wick}`,
      ]),
    );
  });

  if (design.reinforcement)
    test(`${name}: the stick runs through, and guides rest in their funnel clear of the next part`, async () => {
      clear(
        await overlaps(design, [
          `${standing} ${rod}`,
          `${guide} ${rod}`,
          `${tank} ${rod}`,
          `${turnedOver('soil_height', 'base')} ${rod}`,
          'translate([-anchor_x,0,0]) anchor(); translate([0,0,seat_z]) cylinder(d=rod_d,h=soil_height);',
          `${standing} ${guide}`,
          `${guide} ${turnedOver('0', 'section')}`,
          `${guide} ${turnedOver('0', 'base')}`,
        ]),
      );
      blocked(
        await overlaps(design, [
          `${standing} translate([0,0,-0.2]) ${guide}`,
          `${standing} translate([0.5,0,0]) ${guide}`,
          `translate([-anchor_x,0,0]) anchor(); translate([1,0,seat_z]) cylinder(d=rod_d,h=soil_height);`,
          `${tank} translate([1,0,0]) ${rod}`,
        ]),
        'the funnel carries the guide, and foot, guide and tank hold the stick',
      );
    });
}

test('a closed back stays at the back all the way up', async () => {
  const design = { ...PRESETS.large, closed_back_deg: 90 };
  const behind = [-40, -20, 0, 20, 40],
    before = [150, 165, 180, 195, 210];
  const window = (turn: number) =>
    `section(); rotate([0,0,${turn}]) translate([R-6,-0.5,body_z0+body_h/rows/2-0.5]) cube([8,1,1]);`;
  for (const wall_pattern of [0, 1]) {
    const probed = await overlaps({ ...design, wall_pattern }, [...behind, ...before].map(window));
    assert(Math.min(...probed.slice(0, behind.length)) > 0, 'solid behind');
    assert.equal(Math.min(...probed.slice(behind.length)), 0, 'open in front');
  }
});
