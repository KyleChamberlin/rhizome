/*
 RHIZOME | modular moss pole | v0.1.0
 SPDX-License-Identifier: CERN-OHL-P-2.0
 All dimensions are millimeters. Standalone OpenSCAD 2021.01+.
 Print one part at a time. Assembly is a reference view, not a printable mesh.
*/
/* [Part selection] */
part = "section"; // [anchor,base,section,reservoir,lid,rod_guide,test_male,test_female,assembly]

/* [Pot and buried base] */
// Inside diameter at the pot floor, NOT nominal pot size.
pot_bottom_d = 180;
// Optional final disc diameter for pots with a narrower opening; 0 = automatic.
anchor_d_override = 0;
// Smallest inside diameter over the buried pole's path. 0 = use bottom diameter.
pot_path_min_d = 0;
// Vertical distance from pot floor to soil surface.
soil_height = 120;
// Radial clearance between circular disc and pot wall.
anchor_fit_gap = 1.5;
// Radial clearance between pole and pot wall.
pole_wall_gap = 5;
// 0 = centered, 1 = as close to edge as clearance permits.
anchor_bias = 1; // [0:0.05:1]
anchor_plate_h = 6;
// Floor to top shoulder of anchor, excluding male connector.
anchor_height = 22;
anchor_flare = 14;
anchor_hole_d = 8;
anchor_hole_pitch = 20;

/* [Pole and root access] */
pole_d = 65;
// Installed height added by each section; printed height = length + connector.
section_length = 180;
section_wall = 2.8;
base_wall = 3.8;
// Typical arc length between aperture centers.
cell_pitch = 25;
// Typical row height (fitted to the body length).
cell_height = 45;
// Minimum circumferential material between apertures before centerline variation.
cell_web = 5.5;
// Unperforated band around rear (+X); quantized to whole cells.
closed_back_deg = 0; // [0:15:180]
// Maximum inward surface relief. 0 makes the envelope cylindrical.
bark_relief = 1.15; // [0:0.1:2]
organic_seed = 17;

/* [Shared connector family] */
// These dimensions AND pole_d must match for every part in one stack.
thread_pitch = 6;
thread_turns = 3;
thread_depth = 1.8;
thread_crest_width = 1.1;
// Radial gap per side, not diametral clearance. Tune with test parts.
thread_radial_gap = 0.35;
thread_axial_gap = 0.25;
// Material between nominal major radius and outside wall.
thread_wall_land = 4.6;
male_bore_wall = 3.3;

/* [Optional reinforcement] */
// Measure your actual unthreaded shaft; 25.4 mm is only a starting point.
reinforcement = true;
rod_d = 25.4;
rod_radial_gap = 0.6;
// Radial clearance for drop-in guide rings.
guide_fit_gap = 0.25;
guide_h = 3.4;

/* [Water reservoir] */
// Total height ABOVE the section shoulder, including female collar.
reservoir_height = 105;
reservoir_wall = 3.5;
reservoir_floor = 3;
// For removable wicks, NOT calibrated free-flow orifices.
drip_port_d = 2.4;
drip_ports = 3; // [2:1:6]
lid_fit_gap = 0.3;

/* [Preview and quality] */
preview_sections = 2;
thread_facets = 72; // [48,72,96,120]
thread_z_step = 0.45;
cell_horizontal_samples = 8;
cell_vertical_samples = 8;

/* [Hidden] */
E = 0.04;
R = pole_d/2;
A = anchor_d_override>0 ? anchor_d_override/2 : pot_bottom_d/2-anchor_fit_gap;
path_R = (pot_path_min_d>0 ? min(pot_path_min_d,pot_bottom_d) : pot_bottom_d)/2;
anchor_x = anchor_bias*max(0,min(A-R-2,path_R-R-pole_wall_gap));
T = thread_pitch*thread_turns;
major_r = R-thread_wall_land;
minor_r = major_r-thread_depth;
male_bore = minor_r-male_bore_wall;
rod_r = rod_d/2+rod_radial_gap;
base_guide_r = reinforcement ? rod_r : male_bore;
base_h = soil_height-anchor_height;
base_inner = R-base_wall;
female_top = T+0.65;
collar_bottom = T+3;
base_taper_h = max(0,base_inner-base_guide_r)+1.2;
base_min = female_top+4+base_taper_h+4;
section_inner = R-section_wall;
collar_top_h = max(9, section_inner-male_bore+1.3);
body_z0 = collar_bottom-0.35;
body_z1 = section_length-collar_top_h+0.35;
body_h = body_z1-body_z0;
cols = max(5,round(2*PI*R/cell_pitch));
rows = max(1,round(body_h/cell_height));
nh = cell_horizontal_samples;
nv = cell_vertical_samples;
perim = 2*(nh+nv);
ring_n = cols*nh;
ring_pts = (rows+1)*ring_n;
side_pts = rows*cols*(nv-1);
hole_pts = rows*cols*perim;
center_pts = rows*cols;
layer_pts = ring_pts+side_pts+hole_pts+center_pts;
guide_seat_r = male_bore+0.9;
guide_seat_h = guide_h+0.45;
res_z0 = collar_bottom;
vault_r = minor_r+thread_radial_gap;
vault_slope = 0.92; // radial movement per mm rise; <=1 for closing roof.
vault_h = vault_r/vault_slope;
res_floor_z = res_z0+reservoir_floor;
res_apex_z = res_floor_z+vault_h;
res_inner = R-reservoir_wall;
res_min = res_apex_z+8;

function clamp(x,a=0,b=1)=min(b,max(a,x));
function mix(a,b,t)=a+(b-a)*t;
function wrap(x,n)=((x%n)+n)%n;
function angle_dist(a)=abs(wrap(a+180,360)-180);
function v3(r,a,z)=[r*cos(a),r*sin(a),z];
function reverse_face(f)=[for(i=[len(f)-1:-1:0]) f[i]];
// Standard outward winding in helpers; reverse for OpenSCAD convention.
module mesh(p,f) { polyhedron(points=p,faces=[for(q=f) reverse_face(q)],convexity=12); }
function quad(a,b,c,d)=[[a,b,c],[a,c,d]];
module profile(points,fn=thread_facets) { rotate_extrude($fn=fn,convexity=10) polygon(points); }

assert(pole_d>=48 && pole_d<=120,"pole_d supported range: 48..120 mm");
assert(thread_turns>=2 && floor(thread_turns)==thread_turns,"Use at least two full thread turns");
assert(thread_depth>0 && thread_crest_width>0 && thread_pitch>=thread_crest_width+2*thread_depth+0.6,"Thread flanks invalid");
assert(thread_wall_land-thread_radial_gap>=3.0,"Female thread wall too thin");
assert(male_bore>5 && male_bore_wall>=2.6,"Male thread bore / wall invalid");
assert(thread_radial_gap>=0.15 && thread_axial_gap>=0.10,"FDM clearance too small; use coupons");
assert(thread_pitch>=thread_crest_width+2*thread_depth+2*thread_axial_gap+0.3,"Female thread grooves overlap");
assert(!reinforcement || rod_r+3.2<=male_bore,"Rod too large; reduce rod_d or increase pole_d, or disable reinforcement");
assert(thread_facets>=48 && thread_z_step>0 && thread_z_step<=0.7,"Thread mesh resolution too coarse");
assert(part!="anchor" && part!="assembly" || (A>=R+2 && A<=pot_bottom_d/2-anchor_fit_gap && path_R>=R+pole_wall_gap && anchor_plate_h>=4 && anchor_height>=anchor_plate_h+8 && anchor_bias>=0 && anchor_bias<=1),"Pot too narrow or anchor too thin/short");
assert(part!="base" && part!="assembly" || (base_h>=base_min && base_wall>=3 && base_inner>=minor_r+thread_radial_gap),str("Soil too shallow / base wall too thick. Minimum soil height: ",anchor_height+base_min));
assert(part!="section" && part!="assembly" || (body_h>=22 && section_wall>=2.2 && section_inner>=minor_r+thread_radial_gap && cell_web>=4 && cell_pitch>=15 && cell_height>=24 && nh>=4 && nv>=4 && nh%2==0 && nv%2==0 && bark_relief>=0 && bark_relief<=2 && closed_back_deg>=0 && closed_back_deg<=180),"Section too short, walls/cells invalid, or samples not even");
assert(part!="reservoir" && part!="lid" && part!="assembly" || (reservoir_height>=res_min && reservoir_wall>=3 && res_inner>=vault_r+1.4 && reservoir_floor>=2.6 && drip_ports>=2 && drip_ports<=6 && drip_port_d>=1.5 && drip_port_d<=3.2),str("Reservoir dimensions invalid. Minimum reservoir height: ",res_min));
assert(part!="rod_guide" || reinforcement,"Enable reinforcement before exporting a rod guide");
assert(anchor_hole_d>=3 && anchor_hole_pitch>=anchor_hole_d+5,"Anchor hole spacing too small");
assert(anchor_flare>=0 && anchor_fit_gap>=0 && pole_wall_gap>=0,"Invalid anchor clearance or flare");
assert(cell_pitch>cell_web+4,"Cell pitch must leave room for a root opening");

// Helical radial mesh: trapezoidal ridge with ~45 degree printable flanks.
// Cutter is the same family with explicit clearances and widened groove.
function thread_r(a,z,female=false)=
  let(d=abs(wrap(z-thread_pitch*a/360+thread_pitch/2,thread_pitch)-thread_pitch/2),
      w=thread_crest_width/2+(female?thread_axial_gap:0),
      ridge=thread_depth*clamp((w+thread_depth-d)/thread_depth),
      runout=female?max(0,0.90*(female_top-z)):max(0,0.90*min(z,T-z)),
      mouth=female?max(0,thread_depth+0.65-(z+E)*(thread_depth+0.65)/(thread_depth+0.75)):0)
  minor_r+(female?thread_radial_gap:0)+max(mouth,min(ridge,runout));
module thread_solid(zlo=-0.25,zhi=T,female=false) {
  n=thread_facets; m=ceil((zhi-zlo)/thread_z_step);
  p=concat([for(j=[0:m],i=[0:n-1]) let(z=mix(zlo,zhi,j/m),a=360*i/n) v3(thread_r(a,z,female),a,z)],[[0,0,zlo],[0,0,zhi]]);
  f=concat([for(j=[0:m-1],i=[0:n-1]) each quad(j*n+i,j*n+wrap(i+1,n),(j+1)*n+wrap(i+1,n),(j+1)*n+i)],
           [for(i=[0:n-1]) [(m+1)*n,wrap(i+1,n),i]],
           [for(i=[0:n-1]) [(m+1)*n+1,m*n+i,m*n+wrap(i+1,n)]]);
  mesh(p,f);
}
module male_solid(z) { translate([0,0,z]) thread_solid(); }
module female_cut() {
  thread_solid(-E,female_top,true);
  // Entry chamfer is built into the same mesh to avoid coincident surfaces.
}

// Flat circular anchor; off-axis flared load path stays inside disc envelope.
module anchor() {
  sr=reinforcement?rod_r:min(12,male_bore-4);
  drain_r=sr+1.2;
  drain_d=3.5;
  difference() {
    union() {
      profile([[0,0],[A-0.65,0],[A,0.65],[A,anchor_plate_h-0.65],[A-0.65,anchor_plate_h],[0,anchor_plate_h]],96);
      intersection() {
        translate([anchor_x,0,anchor_plate_h-0.2]) cylinder(h=anchor_height-anchor_plate_h+0.2,r1=R+anchor_flare,r2=R,$fn=thread_facets);
        cylinder(h=anchor_height+E,r=A-0.05,$fn=96);
      }
      translate([anchor_x,0,0]) male_solid(anchor_height);
    }
    // Soil/drainage holes. Preserve continuous ligament around flared boss.
    for(i=[-ceil(A/anchor_hole_pitch):ceil(A/anchor_hole_pitch)],j=[-ceil(A/anchor_hole_pitch):ceil(A/anchor_hole_pitch)])
      let(x=(i+0.5*wrap(j,2))*anchor_hole_pitch,y=j*anchor_hole_pitch*sqrt(3)/2)
      if(norm([x,y])<=A-anchor_hole_d/2-5 && norm([x-anchor_x,y])>=R+anchor_flare+anchor_hole_d/2+3)
        translate([x,y,-E]) cylinder(h=anchor_plate_h+2*E,d=anchor_hole_d,$fn=24);
    translate([anchor_x,0,0]) {
      // Blind central rod seat; broad conical opening receives water from base.
      profile([[0,3],[sr,3],[sr,anchor_plate_h+0.5],[male_bore,anchor_height],[male_bore,anchor_height+T+E],[0,anchor_height+T+E]]);
      // Off-axis drains preserve central rod bearing surface.
      for(a=[0,120,240]) {
        translate([drain_r*cos(a),drain_r*sin(a),-E]) cylinder(h=anchor_height+2,d=drain_d,$fn=18);
        // Underside channels: short 3.5 mm bridges, open to pot perimeter.
        rotate([0,0,a]) hull() {
          translate([drain_r,0,-E]) cylinder(h=1.55,d=drain_d,$fn=16);
          translate([2*A+abs(anchor_x),0,-E]) cylinder(h=1.55,d=drain_d,$fn=16);
        }
      }
    }
  }
}

// Enclosed soil-height tube. Male shoulder is exactly at soil datum.
module base() {
  difference() {
    union() {
      cylinder(h=base_h,r=R,$fn=thread_facets);
      male_solid(base_h);
    }
    female_cut();
    profile([[0,female_top-E],[minor_r+thread_radial_gap+0.14,female_top-E],
      [base_inner,female_top+3.5],[base_inner,base_h-3-base_taper_h],
      [base_guide_r,base_h-3],[base_guide_r,base_h+T+E],[0,base_h+T+E]]);
  }
}

// ---------------- Organic perforated shell ----------------
// One indexed manifold mesh: no per-hole CSG booleans. Tile seams share IDs.
function t_body(z)=clamp((z-body_z0)/body_h);
function twist(z)=let(t=t_body(z)) min(1,body_h/(R*5.4))*(3.2*sin(360*t)+1.7*sin(720*t));
function theta(x,z)=(x-0.5)*360/cols+twist(z);
function relief(a,z)=let(t=t_body(z)) bark_relief*pow(sin(180*t),2)*(0.5+0.29*sin(5*a+480*t+organic_seed)+0.21*sin(9*a-620*t+2*organic_seed));
function shell_v(q,inner=false)=let(a=q[0],z=q[1]) v3(R-0.18-relief(a,z)-(inner?section_wall:0),a,z);
function row_z(j)=body_z0+body_h*j/rows;
function border_uv(k)=k<nh?[k/nh,0]:k<nh+nv?[1,(k-nh)/nv]:k<2*nh+nv?[1-(k-nh-nv)/nh,1]:[0,1-(k-2*nh-nv)/nv];
function ring_id(j,i)=j*ring_n+wrap(i,ring_n);
function side_id(j,c,k)=k==0?ring_id(j,c*nh):k==nv?ring_id(j+1,c*nh):ring_pts+(j*cols+wrap(c,cols))*(nv-1)+k-1;
function border_id(j,c,k)=k<nh?ring_id(j,c*nh+k):k<nh+nv?side_id(j,c+1,k-nh):k<2*nh+nv?ring_id(j+1,(c+1)*nh-(k-nh-nv)):side_id(j,c,nv-(k-2*nh-nv));
function hole_id(j,c,k)=ring_pts+side_pts+(j*cols+c)*perim+k;
function center_id(j,c)=ring_pts+side_pts+hole_pts+j*cols+c;
function closed_cell(c)=closed_back_deg>0 && angle_dist(c*360/cols)<closed_back_deg/2;
// Curvilinear leaf: pointed top, asymmetric midrib and deterministic variation.
function leaf_q(j,c,k)=
  let(uv=border_uv(k), phi=atan2(uv[1]-0.5,uv[0]-0.5), t=(1+sin(phi))/2,
      rh=body_h/rows, pitch=2*PI*R/cols,
      v=sin(73*j+109*c+organic_seed), w=sin(151*j-67*c+organic_seed),
      h=rh*(0.78+0.035*v),
      full_w=min(pitch-cell_web-1.8,h*0.46)*(0.88+0.10*(1+w)/2),
      sway=min(1,h/50)*(0.55*sin(360*t+90*v)+0.4*v*(2*t-1)),
      half_w=full_w/2*pow(max(0,sin(180*t)),1.06),
      x=0.5+(sway+(cos(phi)>=0?1:-1)*half_w)/pitch,
      z=row_z(j)+rh/2+(t-0.5)*h+0.55*v)
  [theta(c+x,z),z];
function shell_coords()=concat(
 [for(j=[0:rows],i=[0:ring_n-1]) let(z=row_z(j)) [theta(i/nh,z),z]],
 [for(j=[0:rows-1],c=[0:cols-1],k=[1:nv-1]) let(z=mix(row_z(j),row_z(j+1),k/nv)) [theta(c,z),z]],
 [for(j=[0:rows-1],c=[0:cols-1],k=[0:perim-1]) leaf_q(j,c,k)],
 [for(j=[0:rows-1],c=[0:cols-1]) let(z=(row_z(j)+row_z(j+1))/2) [theta(c+0.5,z),z]]);
module organic_shell() {
  q=shell_coords();
  p=concat([for(u=q) shell_v(u)],[for(u=q) shell_v(u,true)]);
  f=concat(
   [for(j=[0:rows-1],c=[0:cols-1],k=[0:perim-1])
     let(l=wrap(k+1,perim),a=border_id(j,c,k),b=border_id(j,c,l),d=hole_id(j,c,k),e=hole_id(j,c,l),n=layer_pts)
     each concat(quad(a,b,e,d),quad(a+n,d+n,e+n,b+n),
        closed_cell(c)?[[d,e,center_id(j,c)],[d+n,center_id(j,c)+n,e+n]]:quad(d,e,e+n,d+n))],
   [for(i=[0:ring_n-1]) let(a=ring_id(0,i),b=ring_id(0,i+1),n=layer_pts) each quad(a,a+n,b+n,b)],
   [for(i=[0:ring_n-1]) let(a=ring_id(rows,i),b=ring_id(rows,i+1),n=layer_pts) each quad(a,b,b+n,a+n)]);
  mesh(p,f);
}
module lower_collar() {
  difference() {
    cylinder(h=collar_bottom,r=R,$fn=ring_n);
    female_cut();
    profile([[0,female_top-E],[minor_r+thread_radial_gap+0.14,female_top-E],[section_inner,collar_bottom-0.5],[section_inner,collar_bottom+E],[0,collar_bottom+E]],ring_n);
  }
}
module upper_collar() {
  difference() {
    union() {
      translate([0,0,section_length-collar_top_h]) cylinder(h=collar_top_h,r=R,$fn=ring_n);
      male_solid(section_length);
    }
    profile([[0,section_length-collar_top_h-E],[section_inner,section_length-collar_top_h-E],
      [section_inner,section_length-collar_top_h+0.45],[male_bore,section_length-0.5],
      [male_bore,section_length+T-guide_seat_h],[guide_seat_r,section_length+T-guide_seat_h],
      [guide_seat_r,section_length+T+E],[0,section_length+T+E]],ring_n);
  }
}
module section() { union() { lower_collar(); organic_shell(); upper_collar(); } }

// Optional flat drop-in spoke guide. Seats inside each upper neck.
module rod_guide() {
  gr=guide_seat_r-guide_fit_gap;
  difference() {
    union() {
      difference() { cylinder(h=guide_h,r=gr,$fn=thread_facets); translate([0,0,-E]) cylinder(h=guide_h+2*E,r=gr-2.0,$fn=thread_facets); }
      cylinder(h=guide_h,r=rod_r+2.0,$fn=thread_facets);
      for(a=[0,120,240]) rotate([0,0,a]) translate([rod_r, -1.7,0]) cube([gr-rod_r-0.5,3.4,guide_h]);
    }
    translate([0,0,-E]) cylinder(h=guide_h+2*E,r=rod_r,$fn=thread_facets);
  }
}

// ---------------- Water cap ----------------
// Conical underside closes at <45 degrees; matching cone inside chamber sends
// water toward annular trough. No large internal bridge.
function res_outer_r(z)=let(t=clamp((z-res_z0)/(reservoir_height-res_z0))) R-1.1*pow(sin(180*t),2)*(0.72+0.28*sin(360*t));
module port(a) {
  // Inlet in low annulus; outlet inside male bore. Extend both ends.
  r_in=vault_r+0.65; r_out=male_bore-1.0;
  z_in=res_floor_z+2; z_out=res_z0-3.2;
  rotate([0,0,a]) hull() {
    translate([r_in,0,z_in]) sphere(d=drip_port_d,$fn=16);
    translate([r_out,0,z_out]) sphere(d=drip_port_d,$fn=16);
  }
}
module reservoir() {
  difference() {
    profile(concat([[0,0],[R,0],[R,res_z0]],
      [for(i=[1:32]) let(z=mix(res_z0,reservoir_height,i/32)) [res_outer_r(z),z]],[[0,reservoir_height]]));
    female_cut();
    profile([[0,female_top-E],[minor_r+thread_radial_gap+0.14,female_top-E],[vault_r,res_z0],[0,res_z0+vault_h]]);
    profile([[0,res_apex_z],[vault_r,res_floor_z],[res_inner,res_floor_z],[res_inner,reservoir_height+E],[0,reservoir_height+E]]);
    for(i=[0:drip_ports-1]) port(360*i/drip_ports+30);
  }
}
module lid() {
  lip_r=res_inner-lid_fit_gap;
  difference() {
    union() {
      // Print top face down; invert to install. Short tapered skirt.
      profile([[0,0],[R-0.5,0],[R,0.5],[R,2.4],[lip_r,2.4],[lip_r,6.1],[lip_r-0.7,6.8],[lip_r-2.2,6.8],[lip_r-2.2,2.4],[0,2.4]]);
      translate([R-2,0,0]) hull() { cylinder(h=2.4,r=2,$fn=24); translate([2.5,0,0]) cylinder(h=2.4,r=2,$fn=24); }
    }
    translate([0,0,-E]) cylinder(h=7,d=2.2,$fn=24);
  }
}
module test_male() {
  difference() {
    union() { cylinder(h=3,r=R,$fn=thread_facets); male_solid(3); }
    translate([0,0,-E]) cylinder(h=T+3+2*E,r=male_bore,$fn=thread_facets);
  }
}
module test_female() {
  difference() {
    cylinder(h=collar_bottom,r=R,$fn=thread_facets);
    female_cut();
    translate([0,0,female_top-E]) cylinder(h=collar_bottom-female_top+2*E,r=minor_r+thread_radial_gap+0.14,$fn=thread_facets);
  }
}
module assembly() {
  color("#70654e") anchor();
  translate([anchor_x,0,anchor_height]) color("#82765c") base();
  for(i=[0:preview_sections-1]) translate([anchor_x,0,soil_height+i*section_length]) color("#758563") section();
  translate([anchor_x,0,soil_height+preview_sections*section_length]) color("#647556") reservoir();
  translate([anchor_x,0,soil_height+preview_sections*section_length+reservoir_height+2.4]) rotate([180,0,0]) color("#82765c") lid();
}

echo(str("RHIZOME: anchor diameter=",2*A," | offset=",anchor_x," | base shoulder height=",base_h," | thread engagement=",T));
echo(str("Print heights (mm): anchor ",anchor_height+T,", base ",base_h+T,", section ",section_length+T,", reservoir ",reservoir_height));
echo(str("Lattice: ",cols," columns x ",rows," rows; reservoir gross estimate (mL): ",(PI*res_inner*res_inner*(reservoir_height-res_floor_z)-PI*vault_r*vault_r*vault_h/3)/1000));
if(part=="anchor") anchor();
else if(part=="base") base();
else if(part=="section") section();
else if(part=="reservoir") reservoir();
else if(part=="lid") lid();
else if(part=="rod_guide") rod_guide();
else if(part=="test_male") test_male();
else if(part=="test_female") test_female();
else if(part=="assembly") assembly();
else assert(false,str("Unknown part: ",part));
