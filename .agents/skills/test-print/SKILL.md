---
name: test-print
description: Try a new or changed shape on Kyle's printer before it goes into the CAD file. Use when a printed part binds, wobbles, leaks or does not click, when Kyle asks for variants or test pieces to print, or when a fit cannot be settled digitally.
---

# Try it in print first

Small pieces, a few variants, one plate. Nothing in the repository changes until Kyle has held them.

## 1. Find the cause

- What Kyle reports is a fact. Find the numbers in `cad/rhizome.scad` that explain it.
- Reproduce the fault digitally with `overlaps()` from `tests/cad-engine.ts`: centred, and pushed aside by the full
  `lock_radial_gap` in every direction. If the current design does not show the fault there, the check is wrong or the
  cause is another one.

## 2. Make the variants

- Two or three that work in different ways, not one idea in three sizes. Say what each one costs: strength, gaps in the
  wall, a part that would need another version.
- Work in a copy outside the repository, with one setting that picks the variant and `0` for the current design.
  OpenSCAD reads settings in order: set that one before anything computed from it.
- Take the pole diameter of Kyle's newest kit, and cut away all that the test does not need.
- Notches on the outside tell the variants apart: 1, 2 or 3.
- Run the check from step 1 on all of them, `0` included. They go in freely, rest without strain, and do what they
  should also when pushed aside. Export every piece and look at it: closed, one body, right size.

## 3. Lay out the plate

Kyle prints on an Elegoo Neptune 4 Plus, in Polymaker PETG, with OrcaSlicer.

- Start from the presets he names. His own are in `~/Library/Application Support/OrcaSlicer/user/default`: printer
  "Neptune 4 Plus 0.4 - no color pause" and process "Rhizome 0.20mm - 5 walls 40%". Never change those files.
- Write a project (`.3mf`) with the full values and the names of his presets. List what differs from them in
  `different_settings_to_system`.
- For test pieces: 3 walls, 10% infill, no supports, one piece at a time. Leave 100 mm between centres, so that the head
  passes, and put pairs that belong together next to each other in the order. Keep his speed for outer walls: it decides
  the fit.
- Slice the finished file from the command line, with nothing but its own settings, to see that it works. Read time and
  weight from the G-code. Look at the layers where slits, springs and bridges are.
- Hand over the project unsliced, in a folder in `~/Downloads`, with the CAD copy. Open it in a new window, so that his
  own stay as they are: `open -n -a OrcaSlicer <file>`.

## 4. Hand over

Say why it failed, what each variant does and costs, how long it prints, when the first pair is ready, and at most three
things to try with the pieces in his hand. Say that the variants are untested.

## 5. Take the result back

- Write what he found into `docs/REQUIREMENTS.md`, also when no variant works. A result that decides something goes into
  a record.
- The winner enters the CAD file through `change-the-cad`. Its first test is the fault he reported.
