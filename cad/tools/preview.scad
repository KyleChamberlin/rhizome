// Default STL showcase, not the parametric generator.
view = "assembly"; // [assembly,parts,section,reservoir]
module item(name, rgb) { color(rgb) import(str("../stl/",name,".stl"),convexity=12); }
if (view=="assembly") {
 item("anchor",[0.42,0.37,0.27]);
 translate([52.5,0,120]) rotate([180,0,0]) item("base",[0.53,0.47,0.35]);
 translate([52.5,0,300]) rotate([180,0,0]) item("section",[0.48,0.58,0.36]);
 translate([52.5,0,480]) rotate([180,0,0]) item("section",[0.48,0.58,0.36]);
 translate([52.5,0,462]) item("reservoir",[0.33,0.43,0.26]);
 translate([52.5,0,587.4]) rotate([180,0,0]) item("lid",[0.42,0.50,0.32]);
} else if (view=="parts") {
 translate([-140,0,0]) item("anchor",[0.42,0.37,0.27]);
 translate([-5,0,0]) item("base",[0.53,0.47,0.35]);
 translate([83,0,0]) item("section",[0.48,0.58,0.36]);
 translate([171,0,0]) item("reservoir",[0.33,0.43,0.26]);
 translate([171,0,136]) item("lid",[0.42,0.50,0.32]);
 translate([83,-65,0]) item("rod_guide",[0.65,0.53,0.36]);
} else if (view=="section") {
 item("section",[0.48,0.58,0.36]);
} else if (view=="reservoir") {
 item("reservoir",[0.33,0.43,0.26]);
}
