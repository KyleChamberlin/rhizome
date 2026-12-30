/* SPDX-License-Identifier: CERN-OHL-P-2.0 */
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
// Floor to the rim of the socket, where the buried base rests.
anchor_height = 24;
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
// Unperforated band around rear (+X). 360 closes the wall all the way round.
closed_back_deg = 0; // [0:3.6:360]
// Leaves cut openings in the outline of leaf_shape. Wild roots leave a web of climbing branches with more open space.
wall_pattern = 0; // [0:Leaves, 1:Wild roots]
// Wild roots only: typical width of the openings.
gap_width = 22; // [10:1:35]
// Wild roots only: typical width of the branches between them.
branch_width = 5; // [3:0.5:8]
// Maximum inward surface relief. 0 makes the envelope cylindrical.
bark_relief = 1.15; // [0:0.1:2]
organic_seed = 17;
// Outline of the root openings. Mixed gives every opening another leaf, chosen by organic_seed.
leaf_shape = 0; // [0:Classic, 1:Monstera, 2:Blue star fern, 3:Dragon tail, 4:Silver monstera, 5:Golden pothos, 6:Elephant ear, 7:Verrucosum, 8:Mixed]

/* [Twist-lock connector] */
// These dimensions AND pole_d must match for every part in one stack.
connector_engagement = 18;
// Degrees from insertion to lock; the upper part turns clockwise.
lock_turn = 35; // [30:1:40]
lug_depth = 1.8;
// Radial gap per side, not diametral clearance. Tune with test parts.
lock_radial_gap = 0.35;
// How far the tracks pull past the point where the lugs touch. Less if the last bit of the turn is too stiff.
lock_squeeze = 0.1;
// How far the tracks pull the shoulders together over the turn.
cam_draw = 0.6;
// How far each of the three springs bends while turning. More than lock_radial_gap, or a shifted part slips past.
detent_click = 0.5;
// Radial room outside the pilot for lug, gap and socket wall.
connector_land = 5.2;
socket_wall_min = 2.4;
pilot_wall = 3;

/* [Optional reinforcement] */
// Measure your actual unthreaded shaft; 25.4 mm is only a starting point.
reinforcement = true;
rod_d = 25.4;
rod_radial_gap = 0.6;
// Radial clearance of the guide in the funnel of a section.
guide_fit_gap = 0.25;
guide_h = 6;
// Free width for water and moss between guide hub and pilot.
guide_passage = 1.5;

/* [Water reservoir] */
// Height ABOVE the section, excluding the male connector below.
reservoir_height = 105;
reservoir_wall = 3.5;
// Measured square to the sloping floor.
reservoir_floor = 3;
// A wick hangs over this tube; there is no hole in the wet floor.
chimney_bore = 6;
chimney_wall = 2;
// Room between the inner cone and the wall, to clean the tank.
trough_w = 5;
lid_fit_gap = 0.3;
// From the top of the chimney to the rim, for the wick and the lid.
reservoir_headspace = 10;

/* [Preview and quality] */
preview_sections = 2;
assembly_view = "assembled"; // [assembled,exploded,cutaway]
round_facets = 72; // [48,72,96,120]
cell_horizontal_samples = 8;
cell_vertical_samples = 8;

/* [Hidden] */
E = 0.04;
R = pole_d/2;
A = anchor_d_override>0 ? anchor_d_override/2 : pot_bottom_d/2-anchor_fit_gap;
path_R = (pot_path_min_d>0 ? min(pot_path_min_d,pot_bottom_d) : pot_bottom_d)/2;
anchor_x = anchor_bias*max(0,min(A-R-2,path_R-R-pole_wall_gap));
connector_version = "twist-lock-3";
T = connector_engagement;
pilot_r = R-connector_land;
male_bore = pilot_r-pilot_wall;
socket_r = pilot_r+lock_radial_gap;
socket_top = T+0.65;
collar_bottom = T+3;
lug_z0 = T-8;
lug_z1 = T-2;
lug_headroom = 0.3;
key_half = 18;
lug_half = 10;
lugs = [[0,key_half],[120,lug_half],[240,lug_half]];
flank = arc_deg(1.1,pilot_r);
turn_gap = arc_deg(lock_radial_gap,pilot_r);
cam_slope = cam_draw/lock_turn;
front_a = 180;
detents = [64,180,296];
detent_r = 1.6;
detent_fit = 0.1;
// Degrees before the end of the turn at which the bumps drop. Later than this, the lugs already pull too hard.
detent_drop = 2.05;
detent_run = detent_drop*PI/180*socket_r;
detent_foot = half_chord(detent_r);
detent_slack = half_chord(detent_r+detent_fit)-detent_foot;
// Width of the steep back: 45 degrees, or down to 35 degrees where the pole is thick.
detent_back = min(max(detent_run-detent_slack,detent_click),detent_click/tan(35));
detent_edge = detent_foot+max(detent_slack,detent_run-detent_back);
detent_z0 = T-6;
detent_z1 = T-1.5;
tongue_root = 1.5;
tongue_half = min(18,arc_deg(4.5,pilot_r));
tongue_slot = 1.2;
mark_depth = 0.6;
// Bevel of the edges that stand on the print bed.
bed_edge = 0.7;
neck_drop = lock_radial_gap+0.75;
facet_offset = 1.7;
rod_r = rod_d/2+rod_radial_gap;
base_h = soil_height-anchor_height;
base_inner = R-base_wall;
base_taper_h = max(0,base_inner-male_bore)+1.2;
base_min = socket_top+13.3;
soil_drain_w = min(6,R*0.3);
soil_drain_h = min(6,base_h-socket_top-7-soil_drain_w/2);
hole_row = anchor_hole_pitch*sqrt(3)/2;
groove_w = 4;
groove_h = 2;
drain_bite = 1.2;
// A stick this close to the middle would close the pot's own drain hole.
pot_drain_r = 8;
seat_over_drain = reinforcement && anchor_x<rod_r+pot_drain_r;
seat_z = seat_over_drain ? groove_h+3 : 3;
foot_floor = anchor_height-socket_top;
foot_drain_d = min(8,male_bore-rod_r+drain_bite);
foot_drain_r = max(rod_r-drain_bite+foot_drain_d/2,(foot_drain_d/2+1.7)*sqrt(2));
post_w = 3.2;
post_h = 10;
open_drain_r = min(12,male_bore-1.5);
section_inner = R-section_wall;
guide_ledge_r = reinforcement ? male_bore-1.2 : male_bore;
guide_r = male_bore-guide_fit_gap;
guide_skirt_r = guide_ledge_r-guide_fit_gap;
guide_rest = 4.85;
guide_wing_w = 6;
collar_top_h = max(9,section_inner-guide_ledge_r+2.4);
body_z0 = collar_bottom-0.35;
body_z1 = section_length-collar_top_h+0.35;
body_h = body_z1-body_z0;
roots = wall_pattern==1;
around = 2*PI*R;
open_arc = around*(360-closed_back_deg)/360;
// Steepness of the branches: more than 1 prints without supports.
root_steep = 1.25;
root_rise = 1;
root_row = 1.42;
root_pitch = min(gap_width+branch_width,(body_h-1)/(root_rise+0.45));
root_w = min(branch_width,0.4*root_pitch);
leaf_pitch = around/max(5,round(around/cell_pitch));
column_pitch = roots ? root_pitch : leaf_pitch;
narrowest = roots ? root_w+min(5,0.4*root_pitch) : cell_web+6;
wanted_cols = roots ? max(closed_back_deg>0 ? 1 : 4,ceil(open_arc/root_pitch-(closed_back_deg>0 ? 0.15 : 0.4))) : max(1,round(open_arc/leaf_pitch));
open_cols = min(wanted_cols,floor(open_arc/narrowest));
shut_deg = open_cols==0 ? 360 : closed_back_deg;
shut_cols = open_cols==0 ? 8 : shut_deg>0 ? max(2,round((around-open_arc)/column_pitch)) : 0;
cols = open_cols+shut_cols;
pitch = open_cols==0 ? around/8 : open_arc/open_cols;
row_shares = [1,0.76,1,1,1,0.72,0.72,0.76,0.85];
root_top = body_z1-1+0.6*root_w;
root_foot = body_z0+1-0.4*root_w;
root_up = root_rise*pitch;
rows = max(1,roots ? floor((root_top-root_up-body_z0)/(root_row*pitch)+0.12) : round(body_h/(cell_height*row_shares[leaf_shape])));
root_step = (root_top-root_up-body_z0)/rows;
plant_leaf = !roots && leaf_shape>0;
nh = plant_leaf || roots ? 12 : cell_horizontal_samples;
nv = plant_leaf ? 48 : roots ? 10 : cell_vertical_samples;
leaf_share = 0.78;
lobe_end = 0.9;
perim = 2*(nh+nv);
ring_n = cols*nh;
collar_n = roots ? round_facets : ring_n;
ring_pts = (rows+1)*ring_n;
side_pts = rows*cols*(nv-1);
hole_pts = rows*cols*perim;
center_pts = rows*cols;
layer_pts = ring_pts+side_pts+hole_pts+center_pts;
vault_slope = 0.92;
vault_r = socket_r+0.1;
floor_rise = reservoir_floor*sqrt(1+1/pow(vault_slope,2));
res_vault_z = T+0.25;
res_inner = R-reservoir_wall;
res_min = vault_z(0)-T+floor_rise+8;
cone_r = res_inner-trough_w;
trough_z = vault_z(cone_r)+floor_rise;
chimney_r = chimney_bore/2+chimney_wall;
chimney_foot = trough_z+(cone_r-chimney_r)/vault_slope;
reservoir_top = T+reservoir_height;
chimney_top = reservoir_top-reservoir_headspace;
chamber_area = PI*res_inner*res_inner;
cone_mm3 = PI*(pow(cone_r,3)-pow(chimney_r,3))/vault_slope/3;
usable_ml = (chamber_area*(chimney_top-trough_z)-cone_mm3-PI*chimney_r*chimney_r*(chimney_top-chimney_foot))/1000;
chamber_ml = usable_ml+chamber_area*reservoir_headspace/1000;

function arc_deg(length,r)=length/r*180/PI;
function vault_z(r)=res_vault_z+(male_bore-r)/vault_slope;
function clamp(x,a=0,b=1)=min(b,max(a,x));
function mix(a,b,t)=a+(b-a)*t;
function wrap(x,n)=((x%n)+n)%n;
function angle_dist(a)=abs(wrap(a+180,360)-180);
function v3(r,a,z)=[r*cos(a),r*sin(a),z];
function reverse_face(f)=[for(i=[len(f)-1:-1:0]) f[i]];
module mesh(p,f) { polyhedron(points=p,faces=[for(q=f) reverse_face(q)],convexity=12); }
function quad(a,b,c,d)=[[a,b,c],[a,c,d]];
module profile(points,fn=round_facets) { rotate_extrude($fn=fn,convexity=10) polygon(points); }

assert(pole_d>=30 && pole_d<=120,"pole_d supported range: 30..120 mm; under 48 mm for test prints only");
assert(lock_turn>=30 && lock_turn<=40,"lock_turn supported range: 30..40 degrees");
assert(connector_engagement>=16,"Pilot too short to resist bending");
assert(lug_depth>=1.2 && lug_z1-lug_z0>=2*lug_depth+1,"Lugs too shallow or too thin");
assert(lock_radial_gap>=0.15 && lock_radial_gap<=0.8,"lock_radial_gap supported range: 0.15..0.8 mm; use coupons");
assert(lock_squeeze>=-0.2 && lock_squeeze<=0.3,"lock_squeeze supported range: -0.2..0.3 mm; use coupons");
assert(connector_land-lug_depth-lock_radial_gap>=socket_wall_min,"Socket wall behind the tracks too thin; reduce lock_radial_gap or lug_depth");
assert(male_bore>5 && pilot_wall>=2.6,"Pilot bore or wall too small; increase pole_d");
assert((key_half-lug_half)*PI/180*pilot_r>=1.5*lock_radial_gap,"Key lug could enter a normal channel; reduce lock_radial_gap");
assert(detent_click<=0.6,"Detent would overstress its springs");
assert(!reinforcement || rod_r+2+guide_passage+2+guide_fit_gap<=male_bore,str("Rod too large; reduce rod_d or increase pole_d, or disable reinforcement. Largest rod: ",2*(male_bore-5.5-guide_fit_gap-rod_radial_gap)));
assert(round_facets>=48,"Mesh resolution too coarse");
assert(part!="anchor" && part!="assembly" || (A>=R+2 && A<=pot_bottom_d/2-anchor_fit_gap && path_R>=R+pole_wall_gap && anchor_plate_h>=4 && anchor_height>=max(anchor_plate_h+8,socket_top+5) && anchor_bias>=0 && anchor_bias<=1),"Pot too narrow or anchor too thin/short");
assert(part!="base" && part!="assembly" || (base_h>=base_min && base_wall>=3 && base_inner>=socket_r),str("Soil too shallow / base wall too thick. Minimum soil height: ",anchor_height+base_min));
assert(part!="section" && part!="assembly" || (body_h>=10 && section_wall>=2.2 && section_inner>=socket_r && cell_web>=4 && cell_pitch>=15 && cell_height>=24 && nh>=4 && nv>=4 && nh%2==0 && nv%2==0 && bark_relief>=0 && bark_relief<=2 && closed_back_deg>=0 && closed_back_deg<=360),"Section too short, walls/cells invalid, or samples not even");
assert(wall_pattern==0 || wall_pattern==1,"wall_pattern: 0 for leaves, 1 for wild roots");
assert(gap_width>=10 && gap_width<=35,"gap_width supported range: 10..35 mm");
assert(branch_width>=3 && branch_width<=8,"branch_width supported range: 3..8 mm");
assert(leaf_shape>=0 && leaf_shape<=8 && leaf_shape==floor(leaf_shape),"leaf_shape supported range: whole numbers 0..8");
assert(part!="reservoir" && part!="lid" && part!="assembly" || (reservoir_height>=res_min && reservoir_wall>=3 && trough_w>=3 && reservoir_floor>=2.6 && chimney_bore>=4 && chimney_wall>=1.6 && cone_r>chimney_r && reservoir_headspace>=8),str("Reservoir dimensions invalid. Minimum reservoir height: ",res_min));
assert(part!="rod_guide" || reinforcement,"Enable reinforcement before exporting a rod guide");
assert(anchor_hole_d>=3 && anchor_hole_pitch>=anchor_hole_d+5,"Anchor hole spacing too small");
assert(anchor_flare>=0 && anchor_fit_gap>=0 && pole_wall_gap>=0,"Invalid anchor clearance or flare");
assert(cell_pitch>cell_web+4,"Cell pitch must leave room for a root opening");

module sweep(rings) {
  k=len(rings[0][1]);
  n=len(rings);
  mesh([for(q=rings) each [for(u=q[1]) v3(u[0],q[0],u[1])]],
    concat([for(i=[0:n-2],j=[0:k-1]) each quad(i*k+j,(i+1)*k+j,(i+1)*k+wrap(j+1,k),i*k+wrap(j+1,k))],
      [for(j=[1:k-2]) [0,j,j+1]],
      [for(j=[1:k-2]) [(n-1)*k,(n-1)*k+j+1,(n-1)*k+j]]));
}
function arc_steps(from,to)=let(n=ceil((to-from)/2.5)) [for(i=[0:n]) mix(from,to,i/n)];
function lug_underside(a,offset)=lug_z0+cam_slope*(a-offset);
function lug_section(a,centre,depth)=[
  [pilot_r-1,lug_underside(a,centre)-1],[pilot_r+depth,lug_underside(a,centre)+depth],
  [pilot_r+depth,lug_z1-depth],[pilot_r-1,lug_z1+1]];
module lug(centre,half) {
  sweep(concat([[centre-half-flank,lug_section(centre-half-flank,centre,-0.4)]],
    [for(a=arc_steps(centre-half,centre+half)) [a,lug_section(a,centre,lug_depth)]],
    [[centre+half+flank,lug_section(centre+half+flank,centre,-0.4)]]));
}
function track_section(a,centre,depth)=let(floor_z=lug_underside(a,centre)+lock_radial_gap+lock_squeeze,roof_z=lug_z1+lug_headroom) [
  [socket_r-1,floor_z-1],[socket_r+depth,floor_z+depth],
  [socket_r+depth,roof_z-depth],[socket_r-1,roof_z+1]];
module track(centre,half) {
  from=centre-lock_turn-half;
  to=centre+half+turn_gap;
  sweep(concat([for(a=arc_steps(from,to)) [a,track_section(a,centre,lug_depth)]],
    [[to+flank,track_section(to+flank,centre,-0.4)]]));
}
function channel_section(depth)=let(roof_z=lug_z1+lug_headroom) [
  [socket_r-1,-E],[socket_r+depth+0.8+E,-E],[socket_r+depth,0.8],
  [socket_r+depth,roof_z-depth],[socket_r-1,roof_z+1]];
module channel(centre,half) {
  entry=centre-lock_turn;
  reach=half+turn_gap;
  sweep(concat([[entry-reach-flank,channel_section(-0.4)]],
    [for(a=arc_steps(entry-reach,entry+reach)) [a,channel_section(lug_depth)]],
    [[entry+reach+flank,channel_section(-0.4)]]));
}
function half_chord(r)=sqrt(max(0,r*r-pow(detent_r-detent_click,2)));
module detent(foot,back,gap,z0,z1) {
  r=detent_r+gap;
  top=detent_click+gap;
  slope=back/top;
  rim=acos((detent_r-detent_click-0.6)/r);
  shape=concat([[-1,-foot-slope],[top,back-foot]],[for(i=[0:12]) [detent_click-detent_r+r*cos(rim*i/12),r*sin(rim*i/12)]],[[-1,r]]);
  module slab(z,inward) { translate([socket_r-inward,0,z]) linear_extrude(0.01) polygon(shape); }
  hull() { slab(z0,1); slab(z0+1,0); slab(z1-1.01,0); slab(z1-0.01,1); }
}
module bump() { detent(detent_foot,detent_back,0,detent_z0,detent_z1); }
module pocket(gap) {
  foot=detent_edge+half_chord(detent_r+gap)-half_chord(detent_r+detent_fit);
  detent(foot,(detent_click+gap)/tan(70),gap,-2,detent_z1+0.6);
}
module mark(z0,z1) {
  translate([R,0,z0]) rotate([0,0,45]) translate([-mark_depth*sqrt(2)/2,-mark_depth*sqrt(2)/2,0]) cube([2,2,z1-z0]);
}
module male_connector(z) {
  translate([0,0,z]) difference() {
    union() {
      profile([[0,-0.25],[pilot_r+0.6,-0.25],[pilot_r+0.6,0],[pilot_r,0.6],[pilot_r,T-1.5],[pilot_r-1,T],[0,T]]);
      for(l=lugs) lug(l[0],l[1]);
      for(a=detents) rotate([0,0,a]) bump();
    }
    for(a=detents,side=[-1,1]) rotate([0,0,a+side*(tongue_half+arc_deg(tongue_slot/2,pilot_r))])
      translate([male_bore-2,0,tongue_root+tongue_slot/2]) {
        translate([0,-tongue_slot/2,0]) cube([connector_land+pilot_wall+2,tongue_slot,T]);
        rotate([0,90,0]) cylinder(h=connector_land+pilot_wall+2,d=tongue_slot,$fn=24);
      }
  }
}
module lower_mark(z) { rotate([0,0,front_a]) mark(z-6,z+E); }
module socket_cut() {
  rotate([0,0,facet_offset]) profile([[0,-E],[socket_r+0.8+E,-E],[socket_r,0.8],[socket_r,socket_top],[0,socket_top]]);
  for(l=lugs) { track(l[0],l[1]); channel(l[0],l[1]); }
  for(a=detents) {
    rotate([0,0,a]) pocket(detent_fit);
    rotate([0,0,a-lock_turn]) pocket(0.25);
  }
  rotate([0,0,front_a]) mark(-E,6);
  rotate([0,0,front_a-lock_turn]) mark(-E,3);
}
module bed_cylinder(h,fn=round_facets) { profile([[0,0],[R-bed_edge,0],[R,bed_edge],[R,h],[0,h]],fn); }

module hanging() { rotate([180,0,0]) children(); }

module groove(length) {
  translate([length/2,0,0]) rotate([90,0,-90]) linear_extrude(length)
    polygon([[-groove_w/2,-E],[groove_w/2,-E],[groove_w/2,groove_h/2],[groove_w/4,groove_h],[-groove_w/4,groove_h],[-groove_w/2,groove_h/2]]);
}
module underside_grooves() {
  difference() {
    union() {
      for(j=[-ceil(A/hole_row):ceil(A/hole_row)]) if(abs(j*hole_row)<=A-6) translate([0,j*hole_row,0]) groove(2*A+2);
      translate([anchor_x,0,0]) rotate([0,0,90]) groove(2*hole_row);
    }
    if(reinforcement && !seat_over_drain) translate([anchor_x,0,-1]) cylinder(h=groove_h+2,r=rod_r-drain_bite,$fn=48);
  }
}
module foot_bore() {
  translate([0,0,anchor_height]) hanging() socket_cut();
  if(reinforcement) {
    translate([0,0,seat_z]) cylinder(h=anchor_height,r=rod_r,$fn=round_facets);
    for(a=[0:90:270]) rotate([0,0,a]) translate([foot_drain_r,0,-E]) cylinder(h=anchor_height,d=foot_drain_d,$fn=32);
  }
  else translate([0,0,-E]) cylinder(h=anchor_height,r=open_drain_r,$fn=round_facets);
}
module rod_posts() {
  difference() {
    intersection() {
      translate([0,0,anchor_plate_h/2]) cylinder(h=foot_floor-anchor_plate_h/2+post_h,r=min(rod_r+6,male_bore-1),$fn=round_facets);
      for(a=[45:90:315]) rotate([0,0,a]) translate([0,-post_w/2,0]) cube([R,post_w,anchor_height]);
    }
    cylinder(h=anchor_height,r=rod_r,$fn=round_facets);
  }
}
module anchor() {
  difference() {
    union() {
      profile([[0,0],[A-0.65,0],[A,0.65],[A,anchor_plate_h-0.65],[A-0.65,anchor_plate_h],[0,anchor_plate_h]],96);
      intersection() {
        translate([anchor_x,0,0]) profile([[0,anchor_plate_h-0.2],[R+anchor_flare,anchor_plate_h-0.2],[R,anchor_height-7],[R,anchor_height],[0,anchor_height]]);
        cylinder(h=anchor_height+E,r=A-0.05,$fn=96);
      }
    }
    for(i=[-ceil(A/anchor_hole_pitch):ceil(A/anchor_hole_pitch)],j=[-ceil(A/hole_row):ceil(A/hole_row)])
      let(x=(i+0.5*wrap(j,2))*anchor_hole_pitch,y=j*hole_row)
      if(norm([x,y])<=A-anchor_hole_d/2-5 && norm([x-anchor_x,y])>=R+anchor_flare+anchor_hole_d/2+3)
        translate([x,y,-E]) cylinder(h=anchor_plate_h+2*E,d=anchor_hole_d,$fn=24);
    underside_grooves();
    translate([anchor_x,0,0]) foot_bore();
  }
  if(reinforcement) translate([anchor_x,0,0]) rod_posts();
}
module base_bore() {
  profile([[0,socket_top-E],[vault_r,socket_top-E],[base_inner,socket_top+3.5],
    [base_inner,base_h-4-base_taper_h+0.2],[male_bore,base_h-4],[male_bore,base_h+T+E],[0,base_h+T+E]]);
}
module soil_drain(a) {
  rotate([0,0,a]) translate([male_bore-1,0,base_h-5-soil_drain_w/2-soil_drain_h]) rotate([90,0,90]) linear_extrude(R)
    polygon([[-soil_drain_w/2,0],[soil_drain_w/2,0],[soil_drain_w/2,soil_drain_h],[0,soil_drain_h+soil_drain_w/2],[-soil_drain_w/2,soil_drain_h]]);
}
module base() {
  difference() {
    union() {
      bed_cylinder(base_h);
      male_connector(base_h);
    }
    socket_cut();
    lower_mark(base_h);
    base_bore();
    for(a=[60,180,300]) soil_drain(a);
  }
}

function t_body(z)=clamp((z-body_z0)/body_h);
function twist(z)=let(t=t_body(z)) min(1,body_h/(R*5.4))*(3.2*sin(360*t)+1.7*sin(720*t));
function column_edge(x)=let(q=floor(x/cols),c=x-q*cols) 360*q+(shut_cols==0 ? (c-0.5)*360/cols : c<shut_cols ? (c/shut_cols-0.5)*shut_deg : shut_deg/2+(c-shut_cols)*(360-shut_deg)/open_cols);
function theta(x,z)=column_edge(x)+twist(z);
function relief(a,z)=let(t=t_body(z)) bark_relief*pow(sin(180*t),2)*(0.5+0.29*sin(5*a+480*t+organic_seed)+0.21*sin(9*a-620*t+2*organic_seed));
function shell_v(q,inner=false)=let(a=q[0],z=q[1]) v3(R-0.18-relief(a,z)-(inner?section_wall:0),a,z);
function row_z(j)=body_z0+body_h*j/rows;
function border_uv(k)=k<nh?[k/nh,0]:k<nh+nv?[1,(k-nh)/nv]:k<2*nh+nv?[1-(k-nh-nv)/nh,1]:[0,1-(k-2*nh-nv)/nv];
function ring_id(j,i)=j*ring_n+wrap(i,ring_n);
function lean(j)=roots ? j%2*nh/2 : 0;
function side_id(j,c,k)=k==0?ring_id(j,c*nh+lean(j)):k==nv?ring_id(j+1,c*nh+lean(j)):ring_pts+(j*cols+wrap(c,cols))*(nv-1)+k-1;
function border_id(j,c,k)=k<nh?ring_id(j,c*nh+lean(j)+k):k<nh+nv?side_id(j,c+1,k-nh):k<2*nh+nv?ring_id(j+1,(c+1)*nh+lean(j)-(k-nh-nv)):side_id(j,c,nv-(k-2*nh-nv));
function hole_id(j,c,k)=ring_pts+side_pts+(j*cols+c)*perim+k;
function center_id(j,c)=ring_pts+side_pts+hole_pts+j*cols+c;
function open_col(c)=wrap(c,cols)>=shut_cols;
function closed_cell(j,c)=roots ? root_cells[j][c]==[] : !open_col(c);
function classic_leaf_q(j,c,k)=
  let(uv=border_uv(k), phi=atan2(uv[1]-0.5,uv[0]-0.5), t=(1+sin(phi))/2,
      rh=body_h/rows,
      v=sin(73*j+109*c+organic_seed), w=sin(151*j-67*c+organic_seed),
      h=rh*(0.78+0.035*v),
      full_w=min(pitch-cell_web-1.8,h*0.46)*(0.88+0.10*(1+w)/2),
      sway=min(1,h/50)*(0.55*sin(360*t+90*v)+0.4*v*(2*t-1)),
      half_w=full_w/2*pow(max(0,sin(180*t)),1.06),
      x=0.5+(sway+(cos(phi)>=0?1:-1)*half_w)/pitch,
      z=row_z(j)+rh/2+(t-0.5)*h+0.55*v)
  [theta(c+x,z),z];
function leaf_form(slender,base,widest,taper,notch=0,lobes=0,depth=0,hold=0,step=0.12)=[base,widest,taper,notch,lobes,depth,hold,step,slender];
leaf_forms = [
  leaf_form(slender=0.64,base=0.7,widest=0.24,taper=1,notch=0.13,lobes=3,depth=0.3,hold=0.35),
  leaf_form(slender=0.46,base=0.55,widest=0.25,taper=0.85,lobes=4,depth=0.42,hold=0.05,step=0.3),
  leaf_form(slender=0.46,base=0.5,widest=0.35,taper=0.8,lobes=6,depth=0.3,step=0.3),
  leaf_form(slender=0.46,base=0.2,widest=0.4,taper=1.05),
  leaf_form(slender=0.68,base=0.62,widest=0.27,taper=1,notch=0.09),
  leaf_form(slender=0.74,base=0.78,widest=0.2,taper=1,notch=0.18),
  leaf_form(slender=0.7,base=0.7,widest=0.22,taper=1.35,notch=0.16)];
function cell_form(j,c)=leaf_forms[leaf_shape<8 ? leaf_shape-1 : floor(abs(sin(127*j+311*c+53*organic_seed+19))*9973)%7];
function lobe_width(m,t)=m[4]==0 || t>=lobe_end ? 1 :
  let(f=wrap(m[7]+t/lobe_end*(m[4]-m[7]),1),flat=m[7]+m[6])
  f<m[7] ? mix(1-m[5],1,sin(90*f/m[7])) : f<flat ? 1 : mix(1,1-m[5],(f-flat)/(1-flat));
function leaf_width(m,t)=lobe_width(m,t)*
  (t<m[1] ? mix(m[0],1,sin(90*t/m[1])) : max(0.06,pow(max(0,cos(90*(t-m[1])/(1-m[1]))),m[2])));
function leaf_lift(m,s)=m[3]==0 ? -0.05*cos(90*s) : s<0.55 ? mix(m[3],-0.05,sin(90*s/0.55)) : -0.05*cos(90*(s-0.55)/0.45);
function plant_leaf_q(j,c,k)=
  let(m=cell_form(j,c), rh=body_h/rows, h=rh*leaf_share,
      v=sin(73*j+109*c+organic_seed), w=sin(151*j-67*c+organic_seed),
      half_w=min(pitch-cell_web-2.2,h*m[8])*(0.88+0.10*(1+w)/2)/2,
      uv=border_uv(k), s=2*uv[0]-1, t=uv[1], level=k<=nh || k>=nh+nv && k<=2*nh+nv,
      x=(level ? s : sign(s))*half_w*leaf_width(m,t),
      lift=!level ? 0 : t==0 ? h*leaf_lift(m,abs(s)) : half_w*leaf_width(m,1)*(1-abs(s))*1.2,
      sway=min(1,h/50)*0.3*sin(180*t+90*v), z=side_z(j,t)+lift)
  [theta(c+0.5+(sway+x)/pitch,z),z];
function shut_leaf_q(j,c,k)=
  let(uv=border_uv(k), z=side_z(j,mix(0.25,0.75,uv[1]))) [theta(c+mix(0.25,0.75,uv[0]),z),z];
function leaf_q(j,c,k)=roots ? root_q(j,c,k) : closed_cell(j,c) ? shut_leaf_q(j,c,k) : plant_leaf ? plant_leaf_q(j,c,k) : classic_leaf_q(j,c,k);
function ring_x(i)=let(m=i%nh, reach=min(pitch-cell_web-2.2,body_h/rows*leaf_share*0.66)/pitch*0.33)
  !plant_leaf ? i/nh : m==0 ? i/nh : floor(i/nh)+0.5+(2*m/nh-1)*reach;
function side_z(j,t)=plant_leaf ? row_z(j)+body_h/rows*(0.5+(t-0.5)*leaf_share) : mix(row_z(j),row_z(j+1),t);
function hash(a)=let(v=abs(sin(a))*9973) v-floor(v);
function root_x(m)=column_edge(m/2)*PI/180*R;
function root_node(j,m,calm)=
  let(k=wrap(m,2*cols), wild=j>0 && k>2*shut_cols || j>0 && shut_cols==0 ? pitch*calm : 0)
  [root_x(m)+wild*(0.17*sin(360*hash(127*k+53*organic_seed+19)+62*j)+0.1*sin(360*k/cols+41*j+31*organic_seed)),
   j==0 ? root_foot : body_z0+root_step*j+(m%2==j%2 ? root_up : 0)+
     wild*sin(180*j/rows)*(0.22*sin(180*k/cols+97*organic_seed)+0.06*sin(127.1*j+311.7*k+149.4+53.3*organic_seed))];
function root_net(calm)=[for(j=[0:rows]) [for(m=[0:2*cols+2]) root_node(j,m,calm)]];
function climbs(low,high,least)=high[1]-low[1]>=max(least,root_steep*abs(high[0]-low[0]));
function net_climbs(net)=min([for(j=[0:rows],m=[0:2*cols-1]) let(high=m%2==j%2,p=net[j][m],q=net[j][m+1])
  (j==0 || !open_col(floor(m/2)) || (high ? climbs(q,p,0) : climbs(p,q,0))) && (j==rows || !high || climbs(p,net[j+1][m],0.1*pitch+root_w/2)) ? 1 : 0])==1;
function calmest_net(calm,i=0)=let(net=root_net(calm*[1,0.85,0.7,0.55,0.4,0.2,0][i])) i==6 || net_climbs(net) ? net : calmest_net(calm,i+1);
root_web = roots ? calmest_net(min(1,1.35*(1-root_w/pitch))) : [];
function root_inset(j,m)=root_w/2*(1+0.16*sin(127.1*j+311.7*wrap(m,2*cols)+298.8+53.3*organic_seed));
function root_corners(j,c)=
  let(m=2*c+j%2, low=root_web[j], top=root_web[j+1], b=low[m+1], t=top[m+1], left=open_col(c), right=open_col(c+j%2),
      p=[left ? low[m] : mix(b,t,1/3),b,right ? low[m+2] : mix(b,t,1/3),right ? top[m+2] : mix(b,t,2/3),t,left ? top[m] : mix(b,t,2/3)],
      room=min((right ? p[2] : b)[0]-(left ? p[0] : b)[0],(right ? p[3] : t)[0]-(left ? p[5] : t)[0]))
  !left && !right || room<1.25*root_w+min(2.5,0.15*pitch) ? [] :
  let(n=[for(i=[0:5]) let(d=p[(i+1)%6]-p[i]) [-d[1],d[0]]/norm(d)],
      inset=[root_inset(j,left ? m : m+1),root_inset(j,m+1),root_inset(j,right ? m+2 : m+1),root_inset(j+1,right ? m+2 : m+1),root_inset(j+1,m+1),root_inset(j+1,left ? m : m+1)])
  [for(i=[0:5]) let(a=n[(i+5)%6]) p[i]+(a+n[i])*inset[i]/(1+a*n[i])];
root_cells = roots ? [for(j=[0:rows-1]) [for(c=[0:cols-1]) root_corners(j,c)]] : [];
root_round = 0.46;
function root_bend(q,i,t)=let(a=mix(q[i],q[(i+5)%6],root_round),b=mix(q[i],q[(i+1)%6],root_round)) mix(mix(a,q[i],t),mix(q[i],b,t),t);
function root_edge(q,i,f)=
  f<root_round && i!=4 ? root_bend(q,i,0.5+f/2/root_round) :
  f>1-root_round && i!=3 ? root_bend(q,(i+1)%6,0.5-(1-f)/2/root_round) : mix(q[i],q[(i+1)%6],f);
function root_outline(q,k)=
  k<nh ? root_edge(q,floor(2*k/nh),2*k/nh%1) : k<nh+nv ? root_edge(q,2,(k-nh)/nv) :
  k<2*nh+nv ? root_edge(q,3+floor(2*(k-nh-nv)/nh),2*(k-nh-nv)/nh%1) : root_edge(q,5,(k-2*nh-nv)/nv);
function root_ring(j,i)=let(m=floor(2*i/nh),f=2*i/nh-m)
  j==0 ? [root_x(m+f),body_z0] : let(p=mix(root_web[j][m],root_web[j][m+1],f)) j==rows ? [p[0],body_z1] : p;
root_bough = 0.7;
function root_side(j,c,t)=let(i=c*nh+lean(j),low=root_ring(j,i),top=root_ring(j+1,i),fork=root_web[j+1][2*c+j%2])
  j<rows-1 ? mix(low,top,t) : t<root_bough ? mix(low,fork,t/root_bough) : mix(fork,top,(t-root_bough)/(1-root_bough));
function root_border(j,c,k)=let(i=c*nh+lean(j))
  k<nh ? root_ring(j,i+k) : k<nh+nv ? root_side(j,c+1,(k-nh)/nv) : k<2*nh+nv ? root_ring(j+1,i+nh-(k-nh-nv)) : root_side(j,c,1-(k-2*nh-nv)/nv);
function root_centre(j,c)=let(i=c*nh+lean(j)+nh/2) mix(root_ring(j,i),root_ring(j+1,i),0.5);
function on_wall(p)=[p[0]/R*180/PI+twist(p[1]),p[1]];
function root_q(j,c,k)=let(q=root_cells[j][c]) on_wall(q==[] ? mix(root_border(j,c,k),root_centre(j,c),0.5) : root_outline(q,k));
function shell_coords()=concat(
 [for(j=[0:rows],i=[0:ring_n-1]) let(z=row_z(j)) roots ? on_wall(root_ring(j,i)) : [theta(ring_x(i),z),z]],
 [for(j=[0:rows-1],c=[0:cols-1],k=[1:nv-1]) let(z=side_z(j,k/nv)) roots ? on_wall(root_side(j,c,k/nv)) : [theta(c,z),z]],
 [for(j=[0:rows-1],c=[0:cols-1],k=[0:perim-1]) leaf_q(j,c,k)],
 [for(j=[0:rows-1],c=[0:cols-1]) let(z=(row_z(j)+row_z(j+1))/2) roots ? on_wall(root_centre(j,c)) : [theta(c+0.5,z),z]]);
function strip_faces(j,c,k)=
  let(l=wrap(k+1,perim),a=border_id(j,c,k),b=border_id(j,c,l),d=hole_id(j,c,k),e=hole_id(j,c,l))
  plant_leaf && k<nh/2 ? quad(b,e,d,a) : quad(a,b,e,d);
module organic_shell() {
  q=shell_coords();
  p=concat([for(u=q) shell_v(u)],[for(u=q) shell_v(u,true)]);
  f=concat(
   [for(j=[0:rows-1],c=[0:cols-1],k=[0:perim-1])
     let(l=wrap(k+1,perim),d=hole_id(j,c,k),e=hole_id(j,c,l),n=layer_pts)
     each concat(strip_faces(j,c,k),[for(tri=strip_faces(j,c,k)) [tri[0]+n,tri[2]+n,tri[1]+n]],
        closed_cell(j,c)?[[d,e,center_id(j,c)],[d+n,center_id(j,c)+n,e+n]]:quad(d,e,e+n,d+n))],
   [for(i=[0:ring_n-1]) let(a=ring_id(0,i),b=ring_id(0,i+1),n=layer_pts) each quad(a,a+n,b+n,b)],
   [for(i=[0:ring_n-1]) let(a=ring_id(rows,i),b=ring_id(rows,i+1),n=layer_pts) each quad(a,b,b+n,a+n)]);
  mesh(p,f);
}
module lower_collar() {
  difference() {
    bed_cylinder(collar_bottom,collar_n);
    socket_cut();
    profile([[0,socket_top-E],[vault_r,socket_top-E],[section_inner,collar_bottom-0.5],[section_inner,collar_bottom+E],[0,collar_bottom+E]],collar_n);
  }
}
module upper_collar() {
  difference() {
    union() {
      translate([0,0,section_length-collar_top_h]) cylinder(h=collar_top_h,r=R,$fn=collar_n);
      male_connector(section_length);
    }
    lower_mark(section_length);
    profile([[0,section_length-collar_top_h-E],[section_inner,section_length-collar_top_h-E],
      [section_inner,section_length-collar_top_h+0.45],[guide_ledge_r,section_length-1.8],
      [guide_ledge_r,section_length-1],[male_bore,section_length-1],
      [male_bore,section_length+T+E],[0,section_length+T+E]],collar_n);
  }
}
module section() { union() { lower_collar(); organic_shell(); upper_collar(); } }

module rod_guide() {
  difference() {
    union() {
      cylinder(h=guide_h,r=rod_r+2,$fn=round_facets);
      intersection() {
        profile([[0,0],[guide_r,0],[guide_r,2],[guide_skirt_r,2+guide_r-guide_skirt_r],[guide_skirt_r,guide_h],[0,guide_h]]);
        for(a=[0:90:270]) rotate([0,0,a]) translate([0,-guide_wing_w/2,0]) cube([R,guide_wing_w,guide_h]);
      }
    }
    translate([0,0,-E]) cylinder(h=guide_h+2*E,r=rod_r,$fn=round_facets);
  }
}

function res_outer_r(z)=let(t=clamp((z-T-5)/(reservoir_height-5))) R-1.1*pow(sin(180*t),2)*(0.72+0.28*sin(360*t));
module reservoir() {
  difference() {
    union() {
      translate([0,0,T]) hanging() male_connector(0);
      profile(concat([[0,T-neck_drop],[pilot_r,T-neck_drop]],
        [for(i=[0:32]) let(z=mix(T-neck_drop+connector_land,reservoir_top,i/32)) [res_outer_r(z),z]],[[0,reservoir_top]]));
    }
    rotate([0,0,front_a]) mark(T,T+12);
    profile([[0,-E],[male_bore,-E],[male_bore,res_vault_z],[chimney_bore/2,vault_z(chimney_bore/2)],
      [chimney_bore/2,chimney_top-chimney_wall/4],[0,chimney_top-chimney_wall/4]]);
    profile(concat([for(a=[180:-22.5:0]) [(chimney_bore+chimney_wall)/2+chimney_wall/2*cos(a),chimney_top-chimney_wall/2*(1-sin(a))]],
      [[chimney_r,chimney_foot],[cone_r,trough_z],[res_inner,trough_z],[res_inner,reservoir_top+E],
       [0,reservoir_top+E],[0,chimney_top-chimney_wall/2]]));
  }
  if(reinforcement) for(l=lugs) rotate([0,0,l[0]]) translate([rod_r,-1.5,0]) cube([male_bore+0.5-rod_r,3,T]);
}
module lid() {
  lip_r=res_inner-lid_fit_gap;
  difference() {
    union() {
      profile([[0,0],[R-0.5,0],[R,0.5],[R,2.4],[lip_r,2.4],[lip_r,6.1],[lip_r-0.7,6.8],[lip_r-2.2,6.8],[lip_r-2.2,2.4],[0,2.4]]);
      translate([R-2,0,0]) hull() { cylinder(h=2.4,r=2,$fn=24); translate([2.5,0,0]) cylinder(h=2.4,r=2,$fn=24); }
    }
    translate([0,0,-E]) cylinder(h=7,d=2.2,$fn=24);
  }
}
module test_male() {
  difference() {
    union() { bed_cylinder(3); male_connector(3); }
    rotate([0,0,front_a]) mark(1,3+E);
    translate([0,0,-E]) cylinder(h=T+3+2*E,r=male_bore,$fn=round_facets);
  }
}
module test_female() {
  difference() {
    bed_cylinder(collar_bottom);
    socket_cut();
    translate([0,0,socket_top-E]) cylinder(h=collar_bottom-socket_top+2*E,r=vault_r,$fn=round_facets);
  }
}
module stacked(level,z) {
  apart=assembly_view=="exploded" ? 30 : 0;
  translate([0,0,z+level*apart]) rotate([0,0,apart>0 ? level*lock_turn : 0]) children();
}
module full_assembly() {
  top=soil_height+preview_sections*section_length;
  color("#70654e") translate([-anchor_x,0,0]) anchor();
  stacked(1,soil_height) hanging() color("#82765c") base();
  for(i=[0:preview_sections-1]) stacked(2+i,soil_height+i*section_length) {
    translate([0,0,section_length]) hanging() color("#758563") section();
    if(reinforcement) translate([0,0,guide_rest]) hanging() color("#d6ad71") rod_guide();
  }
  stacked(2+preview_sections,top-T) color("#647556") reservoir();
  stacked(3+preview_sections,top+reservoir_height+2.4) hanging() color("#82765c") lid();
}
module assembly() {
  translate([anchor_x,0,0]) difference() {
    full_assembly();
    if(assembly_view=="cutaway") translate([-2*pot_bottom_d,-4*pot_bottom_d,-1]) cube([4*pot_bottom_d,4*pot_bottom_d,10000]);
  }
}

echo(str("RHIZOME: anchor diameter=",2*A," | offset=",anchor_x," | base shoulder height=",base_h," | connector engagement=",T," | guide rest height=",guide_rest));
echo(str("Print heights (mm): anchor ",anchor_height,", base ",base_h+T,", section ",section_length+T,", reservoir ",reservoir_height+T));
echo(str("Lattice: ",cols," columns x ",rows," rows; reservoir chamber (mL): ",chamber_ml,"; usable (mL): ",usable_ml));
echo(str("Connector: ",connector_version,", pole ",pole_d," mm; fits no other version, diameter or screw-thread part"));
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
