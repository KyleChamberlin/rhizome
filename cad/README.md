# RHIZOME

## Parametric, pot-independent moss pole system · v0.9.0

An original modular FDM-printable support for Monstera, Philodendron and other aerial-rooting climbers. Parts join with
a keyed twist lock: push, turn 35 degrees clockwise, click. The buried anchor stands off centre, the shell has
leaf-shaped openings, and a removable reservoir waters the moss through wicks. No external CAD libraries are required.
**Prototype release: checked digitally. Of the lock, test pieces at 45 mm have been printed: they fit snugly, click and
hold by hand. Nothing has been load-tested.**

**Version 0.9.0 has a new lock, `twist-lock-3`, with a louder click.** Print anchor, base, sections, reservoir and fit
coupons from older versions again; do not mix them with new ones. Lid and rod guide since version 0.7.0 still fit. Every
piece stands with its narrow end down, so water runs from each piece into the next and the leaf-shaped openings hang tip
down. Parts fit only their own pole diameter.

![Assembled default model](docs/assembly.png)

![Default component family](docs/components.png)

![Lug side, track side and both locked together, cut open](docs/connector.png)

## Quick start

1. Install [OpenSCAD](https://openscad.org/downloads.html), version 2021.01 or newer. Open `rhizome.scad` and show the
   Customizer (Window > Customizer if hidden). The adjacent `rhizome.json` contains five example presets.
2. Measure the **inside diameter at the floor of the pot** and the vertical distance from the floor to the planned soil
   line. Set `pot_bottom_d` and `soil_height`. If the opening is narrower than the bottom, set `anchor_d_override` to a
   diameter that fits through the opening. If the pot pinches in above the floor, set `pot_path_min_d` to the minimum
   inside diameter along the buried pole's path. The design assumes a roughly circular, reasonably flat interior; it is
   not a universal fit for unusual geometries.
3. Choose `pole_d`, `section_length`, `reservoir_height` and optional reinforcement dimensions. Use `part="assembly"`
   for a reference view; do not export that as a printable STL. Save a Customizer preset so the connector settings
   remain identical for every part.
4. Select `test_male`, render (F6), export STL; repeat for `test_female`. Print both using the same material, nozzle,
   layer height and XY settings planned for the final parts. Lay the female ring down with its marks up and hold the
   male ring above it, narrow end down. Line its mark up with the short mark below, push together, and turn the upper
   ring clockwise until it clicks and its mark is over the long one. It should tighten a little just before the click
   and have no play after it. Raise `lock_radial_gap` if the pilot is hard to push in. Lower `lock_squeeze` if the end
   of the turn is too stiff, raise it if locked parts still have play, and regenerate the matching family. Do not scale
   an STL in the slicer to solve fit problems; that changes the connector dimensions, soil height and rod fit.
5. Select and export each desired part separately: `anchor`, `base`, `section`, `reservoir`, optional `lid`, optional
   `rod_guide`. Repeat the section as needed. Mixed section lengths are allowed if the connector family stays identical.
   Each part is oriented for printing as exported. Base, section, rod guide and lid are turned over in use; anchor and
   reservoir stand as printed.

Pre-exported STL files in `stl/` are the **65 mm default family** only, not customized to your pot. Use the SCAD source
to regenerate.

### Small test prints

Preset "Test 30 mm - small prints" is the smallest kit: a 30 mm pole with one 40 mm section and no rod. It uses the same
lock and gaps as a full-size pole, so it shows whether your printer and gap settings give a working joint. It is not for
holding a plant, and the openings of a section under about 52 mm are too small for roots. Shrinkage grows with diameter:
print the fit coupons again at the real pole diameter before a full kit.

## Design architecture

| Part         | Purpose                                                                                                                                                    | Default physical size / installed dimension                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Anchor       | Flat perforated disc with an off-center boss, a socket facing up and four posts that hold the rod; soil and pot restrain the disc, not a dedicated planter | 177 mm diameter; 24 mm high; pole axis offset 52.5 mm                                                    |
| Base         | Closed outer tube, narrow end down in the anchor, socket at the soil line, windows into the soil                                                           | 96 mm installed height; 114 mm print height                                                              |
| Root section | Continuous shell with leaf-like openings, subtly twisted ribs, optional closed rear band, narrow end down and socket up                                    | 65 mm maximum body diameter; 180 mm installed height; 198 mm print height                                |
| Reservoir    | Narrow end down, 45 degree neck, raised cone, a chimney in the middle for the wick, open fill rim, three ribs that hold the rod                            | 105 mm above the section; 123 mm print height; about 243 mL chamber, 217 mL up to the top of the chimney |
| Lid          | Removable, vented, friction-fit cover; not a pressure seal                                                                                                 | 6.8 mm print height; 67.5 mm maximum width due to tab                                                    |
| Rod guide    | Hub with four wings, resting at the bottom of each section; transfers side loads to a continuous rod, leaves paths for water and moss                      | 48.1 mm diameter; 6 mm high                                                                              |
| Fit coupons  | Actual mating connector geometry, for material/printer calibration                                                                                         | 65 x 65 x 21 mm each                                                                                     |

The joint is a **keyed twist lock, `twist-lock-3`**: an 18 mm pilot, three lugs at 120 degrees and a 35 degree clockwise
turn. One lug is wider, so parts go together one way round only, and every locked part faces the same way. The long
pilot and the broad shoulder are meant to carry bending; the lugs hold the parts together, tighten over the last part of
the turn and take away the play. Bumps on three springs drop into grooves with a click and keep the lugs from turning
back. The male bore is 48.6 mm at the default diameter. Dimensions and limits are in
[the connector specification](docs/twist-lock-3.md).

Marks on the front show the position: the upper part's mark over the short mark below is the way in, and over the long
mark it is locked. To open the joint, turn the upper part back past the click and lift.

### Anchor and soil geometry

The anchor's finished diameter is `pot_bottom_d - 2*anchor_fit_gap`, unless overridden. A 180 mm internal pot floor and
1.5 mm radial clearance produce a 177 mm plate. The pole axis is biased towards +X, bounded by the pole's radius, a
minimum 2 mm plate-edge margin, and `pole_wall_gap` relative to the narrowest pot diameter. `anchor_bias=0` centers the
pole; `1` moves it to the closest admissible edge. A rod seat within 8 mm of the middle of the plate is 2 mm higher,
with the grooves running on below it, so the pot's drain hole stays open. The flare is clipped within the circular plate
envelope. A continuous region around the socket is deliberately kept free from soil holes. Water leaves the pole in two
places. Three windows low in the base wall, up to 6 mm wide, open into the soil just above the lower joint. The rest
runs down into the anchor: with a rod, through four drains of up to 8 mm around the rod seat; without one, through a
single opening of up to 24 mm. Grooves under the plate, 4 mm wide and 2 mm deep, join every soil hole and drain to the
edge, so the pot's own drain hole is not covered. Four posts in the anchor hold the foot of the rod, with open space
between them.

The assembly uses shoulders rather than overall printed heights:

```text
anchor shoulder + base shoulder = soil_height
24 + 96 = 120 mm (default)
base_h = soil_height - anchor_height
section_print_height = section_length + connector_engagement
```

The male stub extends below each shoulder and is hidden in the socket of the piece under it. For unusual pots the disc
might not enter through the mouth or sit on protruding drainage features. The pot and soil must be heavy enough to
resist overturning; the anchor cannot prevent the entire pot tipping. No adhesives or fasteners into the planter are
required.

### Organic shell

Apertures are asymmetric leaf forms in the developed cylindrical surface; cell width and height vary deterministically
with `organic_seed`. The cell grid twists gently along height and the skin has shallow, irregular bark relief. Narrow
pointed upper tips avoid a wide horizontal bridge at the top of each opening. The mesh uses a shared indexed topology
rather than hundreds of expensive cutting booleans. The default has 8 columns by 3 rows (24 openings) with approximate
15–18 mm maximum widths and ~38–41 mm heights. The body is slightly recessed relative to the collars for a clean solid
union; the collars are intentionally continuous structural rings. Optional `closed_back_deg` closes the wall around the
rear (+X) by exactly that angle, up to 360. The openings share out what is left; where less than one fits, the wall
closes completely. Every joint locks facing the same way, so closed backs line up from section to section and point at
the pot edge. Changing `organic_seed` creates visual variation while retaining joint dimensions.

`leaf_shape` picks the outline of the openings: the classic leaf (0), one of seven plants (1 to 7) or a mix of them (8),
where `organic_seed` decides which leaf goes where. Plant leaves print tip up like a pointed arch and hang tip down in
use. No ceiling is flatter than 45 degrees, and at the thinnest level at least as much of the wall is left as in the
classic default pole. Both are checked in the CAD outline, not on a print. The shape does not touch the joints: sections
with different leaves fit each other.

`wall_pattern=1` replaces the leaves with wild roots: a web of branches that split and join on the way up. `gap_width`
sets the typical width of the openings and `branch_width` that of the branches; `organic_seed` decides how the forks
wander. Every edge is steeper than 45 degrees in the CAD outline. About half of a standard section is open, against a
quarter with leaves. Thin branches are weaker; none have been printed or loaded.

### Optional continuous reinforcement

The enclosed riser can be used without a rod even when `reinforcement=true`. For tall poles, measure an actual straight
shaft (a 25.4 mm unthreaded broom-handle shaft is the default). The central seat in the anchor and its four posts hold
the bottom, ribs in the narrow end of the reservoir hold the top, and a guide at the bottom of each section transfers
lateral movement to it. The guide rests on the funnel above the narrow end; put it in before the moss. A continuous rod
may improve stiffness but does not certify a safe height. Use a water-resistant shaft, e.g. fiberglass, aluminum or
sealed wood; exposed wood may swell or decay. Cut the shaft to the soil height plus all sections, less 6 mm: 474 mm for
the default pole. It then ends about 3 mm below the rim of the last section, inside the narrow end of the reservoir. Put
it in after the base, then slide each section and its guide over it. A tall permanent shaft can complicate future
extension or disassembly once roots mature. No rod thread standard is assumed; the plain shaft rests in the socket.

The largest rod is the pole diameter less 29.1 mm: 10.8 mm in a 40 mm pole, 15.8 in 45, 20.8 in 50 and 35.8 in 65. That
keeps 1.5 mm free around the guide hub for water and moss. For a thicker rod, choose a wider pole or disable
reinforcement; the design refuses it rather than thin the connector.

### Watering system

The cap uses an open-top, gently waisted tank. Its dry underside is a cone that closes inward as it rises, so the narrow
end needs no flat ceiling. A 45 degree neck leads out to the wall and leaves a gap of about 4 mm above the pole. The wet
floor above it is a matching cone, 3 mm thick measured square to the slope. It sheds water into a ring-shaped trough at
the wall.

A tube, the **chimney**, stands on the tip of the cone and opens into the space above the moss. Nothing goes through the
wet floor. Hang a cord over the top of the chimney: one end in the trough, the other down the chimney and onto the moss.
The cord soaks up water, lifts it over the edge and lets it down slowly. The hole does not regulate the flow; the cord
does. Without a cord nothing comes out, and there is nothing to plug. If the tank is filled above the chimney, the
surplus runs into the moss, not over the joint.

- **Cord:** a washed, braided nylon or polyester cord, 3 to 4 mm thick. It has to lift the water from the trough to the
  top of the chimney: 90 mm in the default cap. The bore is 6 mm, so there is room for a second cord.
- **Length:** down to the trough outside the chimney, and at least 2 cm onto the moss. In the default cap about 23 cm.
- **Rate:** measure it before use. Wet the cord, hang it in place, fill the cap over a glass and see how much has come
  through after an hour. Slower: a thinner cord. Faster: a second one. No rate has been measured for this design.
- **As the level falls** the flow slows down, and in a tall cap the last water may stay. Wicks differ a lot in how high
  they lift.

Rinse the cap and the cord periodically. Fill with the cap fitted, and remove the lid to refill.

The chamber volume is calculated from the actual trough, cone and chimney. The usable volume ends at the top of the
chimney, 10 mm below the rim. At 65 mm: an 80 mm cap has a usable volume of about 153 mL, 105 mm about 217 mL and 130 mm
about 281 mL. The lowest cap is 40 mm, and more for wide poles, because the cone gets taller with the diameter. A thin
pole holds little water; make the cap taller rather than the cone flatter. No watering interval is known before flow
tests. Excess water may drain down through the base and into the pot; the design does not isolate moss drainage from the
potting mix. A cord, moss or drain may clog; monitor soil moisture and use a draining pot. Test the reservoir separately
for layer-seam leakage and actual wick flow over a tray before use. The lid is vented and removable, not leakproof or
childproof.

## Main parameters (mm unless noted)

| Setting                            |     Default | Meaning                                                        |
| ---------------------------------- | ----------: | -------------------------------------------------------------- |
| `pot_bottom_d`                     |         180 | Interior floor diameter                                        |
| `anchor_d_override`                |           0 | Optional smaller final disc diameter; 0 auto                   |
| `pot_path_min_d`                   |           0 | Minimum inside diameter through buried pole path; 0 uses floor |
| `soil_height`                      |         120 | Floor to planned soil surface                                  |
| `anchor_fit_gap`                   |         1.5 | Disc clearance per side                                        |
| `pole_wall_gap`                    |           5 | Pole clearance from pot wall                                   |
| `anchor_bias`                      |           1 | Off-axis placement, 0..1                                       |
| `anchor_plate_h` / `anchor_height` |      6 / 24 | Plate thickness and floor-to-shoulder height                   |
| `anchor_flare`                     |          14 | Extra radial extent of reinforced boss at plate                |
| `pole_d`                           |          65 | Common outside diameter / connector family                     |
| `section_length`                   |         180 | Installed height gain; add engagement for print size           |
| `section_wall` / `base_wall`       |   2.8 / 3.8 | Nominal shell and buried tube wall                             |
| `cell_pitch` / `cell_height`       |     25 / 45 | Aperture cell targets; actual counts fitted to body            |
| `cell_web`                         |         5.5 | Nominal web before cell variation                              |
| `closed_back_deg`                  |           0 | Closed rear arc, 0 to 360                                      |
| `wall_pattern`                     |           0 | 0 leaves, 1 wild roots                                         |
| `gap_width` / `branch_width`       |      22 / 5 | Wild roots: typical width of openings and branches             |
| `bark_relief` / `organic_seed`     |   1.15 / 17 | Subtle radial relief and reproducible organic variation        |
| `connector_engagement`             |          18 | Pilot length, hidden inside the next part                      |
| `lock_turn`                        |          35 | Degrees from insertion to lock                                 |
| `lug_depth` / `cam_draw`           |   1.8 / 0.6 | How far lugs stand out; pull of the tracks over the turn       |
| `lock_radial_gap` / `lock_squeeze` |  0.35 / 0.1 | Clearance per side; how far the lugs pull past touching        |
| `detent_click`                     |         0.5 | How far each spring bends while turning                        |
| `connector_land` / `pilot_wall`    |     5.2 / 3 | Room outside the pilot; wall of the pilot                      |
| `reinforcement` / `rod_d`          | true / 25.4 | Optional plain-shaft sizing                                    |
| `rod_radial_gap`                   |         0.6 | Rod clearance per side                                         |
| `reservoir_height`                 |         105 | Overall cap above the section shoulder                         |
| `chimney_bore`                     |           6 | Passage for the wick                                           |

For a connector family, keep the connector version, pole diameter, lock settings and resolution the same. Changing the
pot dimensions and section/cap length does not change that family. Changing diameter does. Never mix different diameters
or lock settings. `section_length` is installed shoulder-to-shoulder length, not the STL's total height; check slicer
bed and Z limits. On a nominal 180 mm bed the default 177 mm anchor may leave too little room for a brim. Reduce the
disc override or use a larger bed if needed.

## Printing recommendations (starting points, not a tested profile)

- Material: PETG, ASA or ABS, not PLA. PLA is brittle and goes soft from about 60 °C. PETG is the easiest of the three
  and the only one the lock has been tried in. ASA and ABS need an enclosed printer and good ventilation. ASA copes best
  with sun. Print the coupons and all mating pieces in the same material: the fit differs from one plastic to the next.
- 0.4 or 0.6 mm nozzle, 0.20–0.24 mm layers, calibrated line width. Anchor/base and joint walls: 5–6 perimeters and
  35–50% infill; locally increase infill or perimeters around the boss and neck if your slicer supports modifiers. Avoid
  brittle, poorly bonded prints. Perforated sections: 4–5 perimeters. Reservoir: 5+ perimeters, at least 6 bottom layers
  where applicable, slow outer walls and a calibrated extrusion multiplier; sealing is not guaranteed by geometry alone.
- Use native orientation; supports off for initial prototypes. Organic aperture upper edges, lugs and tracks, base
  reducer and tank vault are designed for gradual closure. A few very short bridges/ledges remain (anchor underside
  channels and 0.8 mm alignment marks). Inspect the sliced layers and overhangs. A brim is appropriate for tall thin
  pieces if needed. Outer bottom edges are bevelled against elephant foot; trim the socket mouth if it still bulges.
- Print the fit coupons before a long print. Increase radial clearance in 0.05–0.10 mm steps if the parts bind. If the
  joint wobbles, decrease cautiously; test with the same filament, machine and orientation.
- Lay stones of 2 to 4 cm on the anchor before filling the pot. Their weight steadies the pole. Leave the 8 mm holes
  open.
- Fill the buried base with rinsed clay pebbles (LECA) of 8 to 16 mm, or with loose moss, so the moss above does not
  sink into it. Beside a rod, pebbles need 16 mm of room to the wall. This has not been tried.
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

Full matched family using the included Python wrapper, with [uv](https://docs.astral.sh/uv/):

```sh
uv run tools/export.py --set pot_bottom_d=165 --set soil_height=105 \
  --set section_length=140 --set reservoir_height=110 --out my-pot
```

The wrapper records settings in `parameters.json`. To export a single component add `--parts section`; choose
alternative presets with `--preset "Compact 50 mm - no rod"` or `--preset "Large 80 mm - moisture back"`. The output
folder is separate from the pre-exported `stl/` files.

Optional mesh verification: `uv run tools/validate.py stl` (or substitute a generated directory).

## Verification and outstanding work

What was checked digitally is in [the validation report](docs/twist-lock-1-validation.md), written for the first lock.
`mise run test:cad` runs the checks of the lock, the stack and the water on the current one. These are checks of the
files, not proof of printability or real-world strength.

Before calling the design production-ready: (1) print the fit coupons and calibrate; (2) dry-assemble anchor, base and
one section, check height and flex; (3) load-test the assembly on a representative pot with damp moss and a filled
reservoir, including lateral loading and tipping stability; (4) leak-test the cap and confirm the wick delivers water
rather than leaking around seams; (5) monitor root access, moss retention, and moisture over time. Revisit joint collar
height, anchor thickness, rod material and section pattern based on these tests. There is no specified safe maximum
height or load. Open hardware license is not a third-party patent/trademark clearance.

## License and inspiration

CERN Open Hardware Licence v2, permissive (`CERN-OHL-P-2.0`). See `LICENSE` and `NOTICE`. The project is intended for
open-source modification and sharing. The supplied BravePot listing is a functional reference for a stackable moss
support and top watering only; no proprietary CAD or meshes were copied. RHIZOME is a working project name, not a
trademark availability claim.
