/* SPDX-License-Identifier: CERN-OHL-P-2.0 */
use <../rhizome.scad>
scene = "components"; // [components,connector]
earth = "#82765c";
leaf = "#758563";
moss = "#647556";
gold = "#d6ad71";

module opened(size=200) {
  difference() {
    children();
    translate([-size,-2*size,-1]) cube([2*size,2*size,2*size]);
  }
}
module components() {
  color("#70654e") translate([-110,0,0]) rotate([0,0,-90]) anchor();
  color(earth) translate([50,0,0]) rotate([0,0,-60]) base();
  color(leaf) translate([140,0,0]) rotate([0,0,-60]) section();
  color(gold) translate([140,-75,0]) rod_guide();
  color(moss) translate([230,0,0]) reservoir();
  color(earth) translate([230,0,143]) rotate([180,0,0]) lid();
}
module connector() {
  color(earth) translate([-85,0,21]) rotate([180,0,0]) rotate([0,0,-55]) test_female();
  color(leaf) translate([0,0,21]) rotate([180,0,0]) rotate([0,0,-100]) test_male();
  translate([85,0,0]) {
    color(earth) render(convexity=6) opened() translate([0,0,21]) rotate([180,0,0]) test_female();
    color(leaf) render(convexity=6) opened() translate([0,0,24]) rotate([180,0,0]) test_male();
  }
}

if(scene=="components") components();
else connector();
