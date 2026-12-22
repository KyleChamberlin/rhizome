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
  color(earth) translate([230,0,125]) rotate([180,0,0]) lid();
}
module connector() {
  color(earth) translate([-85,0,0]) rotate([0,0,-55]) test_male();
  color(leaf) rotate([0,0,-100]) translate([0,0,21]) rotate([180,0,0]) test_female();
  translate([85,0,0]) {
    color(earth) opened() test_male();
    color(leaf) translate([0,0,3]) opened() test_female();
  }
}

if(scene=="components") components();
else connector();
