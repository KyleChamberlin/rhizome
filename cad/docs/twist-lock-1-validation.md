# Validation report: twist-lock-1, CAD 0.2.0

22 December 2026. Everything here was measured on files. **Nothing has been printed, loaded, wetted or grown on.**

**Note of 23 December 2026, CAD 0.7.0:** the pieces now stand with the narrow end down. The rings and the section have
the same triangles as before, so the results for the joint still hold. The results for the stack and the sliced kits
below are from the older anchor, base, reservoir and guide. The new ones were checked in the same way for 12 poles by
`mise run test:cad`, and the default family was sliced once with supports off: anchor, base, reservoir, guide and
section, no support material in any file.

**Note of 24 December 2026, CAD 0.8.0:** `twist-lock-2` replaced this lock after Kyle's prints. Since CAD 0.9.0 it is
[`twist-lock-3`](twist-lock-3.md).

## The joint

The two fit coupons were moved through their whole path in the CAD engine and the volume where they overlap was
measured. Zero means they do not touch. Seven diameters (30, 40, 45, 50, 65, 80, 120 mm) at gaps of 0.15, 0.35 and 0.8
mm.

| Check                                                  | Positions | Result in all 21 cases                 |
| ------------------------------------------------------ | --------: | -------------------------------------- |
| Pushing in, then turning 35°, tongue left out          |        36 | no overlap                             |
| At rest, before and after the turn, tongue included    |         2 | no overlap                             |
| Halfway, tongue included, parts centred                |         1 | 1.4 to 1.5 mm³: the click              |
| Pulled up 0.45 mm when locked                          |         1 | blocked                                |
| Turned past the stop                                   |         1 | blocked, barely at 30 mm with 0.8 gap  |
| Wrong angles, centred and pushed aside by the full gap |       190 | blocked every time                     |

Overlap in mm³ at the default gap:

| Pole (mm) | Pulled up | Past the stop | Weakest wrong angle |
| --------: | --------: | ------------: | ------------------: |
|        30 |       4.3 |           2.9 |                 7.1 |
|        40 |       6.3 |           6.1 |                13.7 |
|        45 |       7.3 |           7.6 |                16.8 |
|        50 |       8.2 |           9.0 |                19.7 |
|        65 |      11.1 |          13.5 |                28.0 |
|        80 |      14.0 |          17.9 |                36.4 |
|       120 |      21.9 |          29.4 |                59.1 |

Tilting the parts against each other was not tried. Neither was the click with the parts pushed aside. Kyle's print
showed on 23 December that it does not hold. Measured afterwards at 45 mm: pushed away from the bump by the full gap,
0.035 mm³ of overlap is left.

## The stack

For the five presets, the 40 mm pole with a rod and the 65 mm pole with the thickest rod:

- Neighbouring locked parts do not overlap, from anchor to lid, and all face the rear.
- The rod passes base, sections, guides and reservoir. Guides rest on their ledge and clear the part above.
- All wick passages open inside the bore, and a 2.4 mm column hangs free below each of them.

112 random designs, 825 parts: every file closed, one body where expected, and within 0.01 mm of the plan.

## Printability

Six kits (30, 40, 45, 50, 65 mm, and 65 mm without a rod), 45 parts, in their print position:

- **Sliced** with OrcaSlicer 2.4.2, supports off: Elegoo Neptune 4 Plus, 0.4 nozzle, 0.20 mm layers, 5 walls, 40%
  infill, the Elegoo PETG profile. All sliced; no support material in any file.
- **Layer by layer:** no layer starts in mid-air. Steps wider than 45° allows are the 0.8 mm tops of the alignment
  marks, up to 0.5 mm in the openings of the shortest section, and the 3.5 mm drain channels under the anchor, as
  before.
- **Walls** thinner than 1.2 mm: only the bevelled tip of the pilot and small spots beside the wick holes.

| Pole (mm) | Coupons, time | Coupons (g) | Whole kit, one section (g) |
| --------: | ------------: | ----------: | -------------------------: |
|        30 |        52 min |          14 |                         95 |
|        40 |        58 min |          20 |                        232 |
|        45 |        61 min |          23 |                        272 |
|        50 |        65 min |          27 |                        294 |
|        65 |        77 min |          36 |                        516 |

## Departures from the brief

- No reducer between diameters and no reservoir body narrower than its collar. The brief allowed both, asked for
  neither.
- 30 mm stays, for test prints only. 40 mm is the smallest pole offered for a plant.
- No lip against water creeping under the cone: it cannot be printed without supports.
- No comparison with the thread. The threaded parts can still be made from commit `0cd690f`.

## To do in plastic

1. Coupons at 30 mm, then at the real diameter. Note both gaps, how the click feels and whether it holds.
2. Fifty turns, wet, with moss debris in the tracks. Look for wear and a tired tongue.
3. Pull, twist and bend a locked pair until something gives, next to a threaded pair.
4. A 40 mm stack and a 65 mm stack: height, wobble and whether the backs line up.
5. Reservoir over a tray: seams, creeping water at the joint, and flow through one wick over a day.
