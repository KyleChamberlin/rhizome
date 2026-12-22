# RHIZOME

## Parametric, pot-independent moss pole system · v0.1.0

An original modular FDM-printable support for Monstera, Philodendron and other aerial-rooting climbers. Designed around
a common threaded interface, a buried off-axis anchor, a closed buried riser, organic leaf-shaped apertures, and a
removable wick-fed reservoir. No external CAD libraries are required.
**Prototype release: digitally validated, not physically printed or load-tested.**

![Assembled default model](docs/assembly.png)

![Default component family](docs/components.png)

## Quick start

1. Install [OpenSCAD](https://openscad.org/downloads.html), version 2021.01 or newer. Open `rhizome.scad` and show the
   Customizer (Window > Customizer if hidden). The adjacent `rhizome.json` contains four example presets.
2. Measure the **inside diameter at the floor of the pot** and the vertical distance from the floor to the planned soil
   line. Set `pot_bottom_d` and `soil_height`. If the opening is narrower than the bottom, set `anchor_d_override` to a
   diameter that fits through the opening. If the pot pinches in above the floor, set `pot_path_min_d` to the minimum
   inside diameter along the buried pole's path. The design assumes a roughly circular, reasonably flat interior; it is
   not a universal fit for unusual geometries.
3. Choose `pole_d`, `section_length`, `reservoir_height` and optional reinforcement dimensions. Use `part="assembly"`
   for a reference view; do not export that as a printable STL. Save a Customizer preset so the connector settings
   remain identical for every part.
4. Select `test_male`, render (F6), export STL; repeat for `test_female`. Print both using the same material, nozzle,
   layer height and XY settings planned for the final parts. Test engagement by hand. Adjust `thread_radial_gap` and, if
   necessary, `thread_axial_gap`, and regenerate the matching family. Do not scale an STL in the slicer to solve fit
   problems; that changes the connector dimensions, soil height and rod fit.
5. Select and export each desired part separately: `anchor`, `base`, `section`, `reservoir`, optional `lid`, optional
   `rod_guide`. Repeat the section as needed. Mixed section lengths are allowed if the connector family stays identical.
   Each part is oriented for printing as exported; the lid prints top-face down and is inverted in service.

Pre-exported STL files in `stl/` are the **65 mm default family** only, not customized to your pot. Use the SCAD source
to regenerate.

### Small test prints

Preset "Test 30 mm - small prints" is the smallest kit: a 30 mm pole with one 40 mm section and no rod. It uses the same
thread and gaps as a full-size pole, so it shows whether your printer and gap settings give a working joint. It is not
for holding a plant, and the openings of a section under about 52 mm are too small for roots. Shrinkage grows with
diameter: print the fit coupons again at the real pole diameter before a full kit.

## Design architecture

| Part         | Purpose                                                                                                                       | Default physical size / installed dimension                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Anchor       | Flat perforated disc with flared off-center shoulder and male thread; soil and pot restrain the disc, not a dedicated planter | 177 mm diameter; 22 mm shoulder, 40 mm max print height; pole axis offset 52.5 mm |
| Base         | Closed outer tube with thick upper collar, female bottom and male top, central passage for optional rod                       | 98 mm installed height; 116 mm print height                                       |
| Root section | Continuous shell with leaf-like openings, subtly twisted ribs, optional closed rear band and male/female collars              | 65 mm maximum body diameter; 180 mm installed height; 198 mm print height         |
| Reservoir    | Female collar, conical vaulted underside and matching internal raised cone, 3 inclined wick ports, open fill rim              | 105 mm tall; about 193 mL gross geometric volume before headspace                 |
| Lid          | Removable, vented, friction-fit cover; not a pressure seal                                                                    | 6.8 mm print height; 67.5 mm maximum width due to tab                             |
| Rod guide    | Drop-in spoke washer seats in upper connector; transfers side loads to a continuous rod, leaves paths for water and moss      | 46.9 mm diameter; 3.4 mm thick                                                    |
| Fit coupons  | Actual mating connector geometry, for material/printer calibration                                                            | 65 x 65 x 21 mm each                                                              |

The actual joint is **one-start, 6 mm pitch, three turns, 18 mm engagement** with tapered trapezoidal flanks, a lead-in
and an end runout. The broad shoulder carries compressive load and limits insertion. It is a threaded connection, not
the reference product's quarter-turn lock. The male bore is nominally 45.6 mm at the default diameter; optional rod
guide reduces the local opening.

### Anchor and soil geometry

The anchor's finished diameter is `pot_bottom_d - 2*anchor_fit_gap`, unless overridden. A 180 mm internal pot floor and
1.5 mm radial clearance produce a 177 mm plate. The pole axis is biased towards +X, bounded by the pole's radius, a
minimum 2 mm plate-edge margin, and `pole_wall_gap` relative to the narrowest pot diameter. `anchor_bias=0` centers the
pole; `1` moves it to the closest admissible edge. The flare is clipped within the circular plate envelope. A continuous
region around the socket is deliberately kept free from soil holes. Three small bottom drains and shallow underside
channels prevent the central socket becoming a sealed sump; channels require short ~3.5 mm bridges. Most of the
underside remains flat.

The assembly uses shoulders rather than overall printed heights:

```text
anchor shoulder + base shoulder = soil_height
22 + 98 = 120 mm (default)
base_h = soil_height - anchor_height
section_print_height = section_length + thread_pitch*thread_turns
```

The male stub extends above each shoulder, but is covered by its mating female socket when assembled. For unusual pots
the disc might not enter through the mouth or sit on protruding drainage features. The pot and soil must be heavy enough
to resist overturning; the anchor cannot prevent the entire pot tipping. No adhesives or fasteners into the planter are
required.

### Organic shell

Apertures are asymmetric leaf forms in the developed cylindrical surface; cell width and height vary deterministically
with `organic_seed`. The cell grid twists gently along height and the skin has shallow, irregular bark relief. Narrow
pointed upper tips avoid a wide horizontal bridge at the top of each opening. The mesh uses a shared indexed topology
rather than hundreds of expensive cutting booleans. The default has 8 columns by 3 rows (24 openings) with approximate
15–18 mm maximum widths and ~38–41 mm heights. The body is slightly recessed relative to the collars for a clean solid
union; the collars are intentionally continuous structural rings. Optional `closed_back_deg` closes complete cells
around the rear (+X), e.g. 135 degrees; actual closed angle is quantized to cell spacing. The rear is nominally clocked
to the pot edge, but final angular position depends on print fit and shoulder seating. Changing `organic_seed` creates
visual variation while retaining joint dimensions.

### Optional continuous reinforcement

The enclosed riser can be used without a rod even when `reinforcement=true`. For tall poles, measure an actual straight
shaft (a 25.4 mm unthreaded broom-handle shaft is the default). The blind central seat on the anchor floor supports it,
the base's upper collar guides it, and optional spoke rings seated in each moss section's upper male neck transfer
lateral movement to it. A continuous rod may improve stiffness but does not certify a safe height. Use a water-resistant
shaft, e.g. fiberglass, aluminum or sealed wood; exposed wood may swell or decay. The shaft must extend through the
guide rings, but end below the top of the last male neck so the cap can seat. Fit and install the rod before
packing/stacking; slide the parts over the shaft and add each guide before the next part. A tall permanent shaft can
complicate future extension or disassembly once roots mature. No rod thread standard is assumed; the plain shaft rests
in the socket.

If the selected pole is too narrow for the configured rod, disable reinforcement or reduce `rod_d`. A 50 mm family works
with `reinforcement=false` (default 25.4 mm rod is too large). The design assertions reject incompatible dimensions
rather than silently weakening the connectors.

### Watering system

The cap uses an open-top, gently waisted tank. Its underside is a conical vault whose wall closes inward gradually, so
the large female opening needs no spanning ceiling. The matching raised cone on the tank floor directs water into a low
annular trough. Three inclined ports route water into the upper section's central opening, inside the connector rather
than onto the external shoulder. Add synthetic wicking cord to regulate the flow. The 2.4 mm ports are
**wick passages, not precision drip emitters**. Empty ports can drain the reservoir quickly; use tightly fitting wick or
removable silicone plugs for unused outlets. Thread a wick through each used port from above; keep a short tail
contacting the upper moss (avoid tangling on a guide or when turning the cap). Test with one wick and plugged remaining
ports; increase the number of wicks only as needed. Rinse debris periodically. Fill with the cap fitted, and remove/vent
the lid to refill.

The nominal gross capacity is estimated geometrically as the cylindrical chamber volume minus the raised cone; real
usable capacity is lower with headspace, cord and any water below the port mouths. At 65 mm, approximate gross
capacities: 80 mm cap ~127 mL, 105 mm ~193 mL, 130 mm ~259 mL. The minimum cap height depends on the thread and pole
diameter, because the vaulted roof requires space. The default minimum is about 61 mm. Increase `reservoir_height` for
more capacity; do not assume a calibrated watering duration. Excess water may drain down through the base and into the
pot; the design does not isolate moss drainage from the potting mix. A port, moss or drain may clog; monitor soil
moisture and use a draining pot. Test the reservoir separately for layer-seam leakage and actual wick flow over a tray
before use. The lid is vented and removable, not leakproof or childproof.

## Main parameters (mm unless noted)

| Setting                                  |     Default | Meaning                                                        |
| ---------------------------------------- | ----------: | -------------------------------------------------------------- |
| `pot_bottom_d`                           |         180 | Interior floor diameter                                        |
| `anchor_d_override`                      |           0 | Optional smaller final disc diameter; 0 auto                   |
| `pot_path_min_d`                         |           0 | Minimum inside diameter through buried pole path; 0 uses floor |
| `soil_height`                            |         120 | Floor to planned soil surface                                  |
| `anchor_fit_gap`                         |         1.5 | Disc clearance per side                                        |
| `pole_wall_gap`                          |           5 | Pole clearance from pot wall                                   |
| `anchor_bias`                            |           1 | Off-axis placement, 0..1                                       |
| `anchor_plate_h` / `anchor_height`       |      6 / 22 | Plate thickness and floor-to-shoulder height                   |
| `anchor_flare`                           |          14 | Extra radial extent of reinforced boss at plate                |
| `pole_d`                                 |          65 | Common outside diameter / connector family                     |
| `section_length`                         |         180 | Installed height gain; add engagement for print size           |
| `section_wall` / `base_wall`             |   2.8 / 3.8 | Nominal shell and buried tube wall                             |
| `cell_pitch` / `cell_height`             |     25 / 45 | Aperture cell targets; actual counts fitted to body            |
| `cell_web`                               |         5.5 | Nominal web before cell variation                              |
| `closed_back_deg`                        |           0 | Closed rear arc (whole cells)                                  |
| `bark_relief` / `organic_seed`           |   1.15 / 17 | Subtle radial relief and reproducible organic variation        |
| `thread_pitch` / `thread_turns`          |       6 / 3 | Shared connector pitch and turns                               |
| `thread_depth`                           |         1.8 | Ridge radial depth                                             |
| `thread_radial_gap` / `thread_axial_gap` | 0.35 / 0.25 | Per-side radial and flank clearance                            |
| `reinforcement` / `rod_d`                | true / 25.4 | Optional plain-shaft sizing                                    |
| `rod_radial_gap`                         |         0.6 | Rod clearance per side                                         |
| `reservoir_height`                       |         105 | Overall cap above the section shoulder                         |
| `drip_ports` / `drip_port_d`             |     3 / 2.4 | Wick count and passage diameter                                |

For a connector family, keep pole diameter, thread geometry, thread tolerance settings and resolution the same. Changing
the pot dimensions and section/cap length does not change that family. Changing diameter does. Never mix different
diameters or thread settings. `section_length` is installed shoulder-to-shoulder length, not the STL's total height;
check slicer bed and Z limits. On a nominal 180 mm bed the default 177 mm anchor may leave too little room for a brim.
Reduce the disc override or use a larger bed if needed.

## Printing recommendations (starting points, not a tested profile)

- Material: PETG for a moist environment; ASA may be useful for warm/outdoor use if your printer can handle it. PLA can
  be useful for fit coupons but creep, heat and sustained loads make it a less desirable choice for a permanent wet
  support. Use compatible material for all mating pieces.
- 0.4 or 0.6 mm nozzle, 0.20–0.24 mm layers, calibrated line width. Anchor/base and joint walls: 5–6 perimeters and
  35–50% infill; locally increase infill or perimeters around the boss and neck if your slicer supports modifiers. Avoid
  brittle, poorly bonded prints. Perforated sections: 4–5 perimeters. Reservoir: 5+ perimeters, at least 6 bottom layers
  where applicable, slow outer walls and a calibrated extrusion multiplier; sealing is not guaranteed by geometry alone.
- Use native orientation; supports off for initial prototypes. Organic aperture upper edges, thread flanks, base reducer
  and tank vault are designed for gradual closure. A few very short bridges/ledges remain (anchor underside channels,
  small seam ledges and wick passages). Inspect the sliced layers and overhangs. A brim is appropriate for tall thin
  pieces if needed; remove elephant foot from threads.
- Print the fit coupons before a long print. Increase radial clearance in 0.05–0.10 mm steps if the parts bind. If
  threads are loose, decrease cautiously; test with the same filament, machine and orientation.
- Fill sections with damp long-fiber sphagnum moss, not tightly compressed. Guide aerial roots through apertures or
  against the moss; soft plant ties can hold stems temporarily. Do not force growing roots through a narrow hole. Once
  roots colonize the pole, disassembly can damage them. Add new sections at the top, moving the reservoir up with
  growth.

## Export from the command line

Single custom part:

```sh
openscad --export-format binstl -o section-120.stl \
  -D 'part="section"' -D 'pole_d=65' -D 'section_length=120' rhizome.scad
```

Full matched family using the included Python wrapper (standard library only):

```sh
python3 tools/export.py --set pot_bottom_d=165 --set soil_height=105 \
  --set section_length=140 --set reservoir_height=110 --out my-pot
```

The wrapper records settings in `parameters.json`. To export a single component add `--parts section`; choose
alternative presets with `--preset "Compact 50 mm - no rod"` or `--preset "Large 80 mm - moisture back"`. The output
folder is separate from the pre-exported `stl/` files.

Optional mesh verification: `python3 -m pip install trimesh numpy`, then `python3 tools/validate.py stl` (or substitute
a generated directory).

## Verification and outstanding work

All eight default STLs were generated from the supplied SCAD with OpenSCAD 2021.01, and were checked for watertight mesh
topology, consistent winding, positive enclosed volume, one connected body, and near-zero-area triangles. See
`docs/mesh-validation.txt`. Nominal connector coupon collision checks at 0.03, 3, 6, 12 and 16 mm axial separations
(with the corresponding screw rotations) had no positive-volume intersection. Additional 50 and 80 mm parameter variants
are recorded in `docs/variant-validation.txt`. These checks are digital geometry checks, not proof of printability or
real-world strength.

Before calling the design production-ready: (1) print the thread coupons and calibrate; (2) dry-assemble anchor, base
and one section, check height and flex; (3) load-test the assembly on a representative pot with damp moss and a filled
reservoir, including lateral loading and tipping stability; (4) leak-test the cap and confirm each wick path delivers
water rather than leaking around seams; (5) monitor root access, moss retention, and moisture over time. Revisit joint
collar height, anchor thickness, rod material and section pattern based on these tests. There is no specified safe
maximum height or load. Open hardware license is not a third-party patent/trademark clearance.

## License and inspiration

CERN Open Hardware Licence v2, permissive (`CERN-OHL-P-2.0`). See `LICENSE` and `NOTICE`. The project is intended for
open-source modification and sharing. The supplied BravePot listing is a functional reference for a stackable moss
support and top watering only; no proprietary CAD or meshes were copied. RHIZOME is a working project name, not a
trademark availability claim.
