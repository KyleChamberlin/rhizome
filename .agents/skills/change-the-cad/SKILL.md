---
name: change-the-cad
description: Change the shape, size or limits of a printed part, or the data that describes a design, without breaking parts people already printed. Use before editing cad/rhizome.scad, the planners in core/src/lib.rs and site/model.ts, their fixtures, or the design file and CAD worker messages.
---

# Change the CAD

## 1. Before you edit

- Does a part that is already printed stop fitting? Then Kyle decides. The lock is specified in
  `cad/docs/twist-lock-2.md`; its lugs, angles, fixed sizes and gap rules need a new connector name when they change.
- Read `docs/REQUIREMENTS.md` for what the pole must do.
- See a test fail first: `tests/stack.cad.ts` for fit, `tests/drainage.py` for water, `tests/cad-limits.test.ts` for
  limits.

## 2. Edit

- `cad/rhizome.scad` is the only source of shapes. Never edit or scale an STL, and copy no other vendor's model.
- Parts print without supports: nothing flatter than 45 degrees, short bridges aside.
- Heights count from shoulder to shoulder. Do not shorten a part to fit a printer.
- A size or limit changes in the CAD file, `core/src/lib.rs` and `site/model.ts` together, with
  `tests/planner-fixtures.json` and `tests/dimension-limits.json`. The asserts in the CAD file have the last word.
- When a part moves or changes shape, the app has its own copies of it: `site/placement.ts`, the schematic in
  `site/app.ts`, `site/beta/sketch.ts`, `pole.ts`, `watering.ts` and `builder.ts`. The words are in `site/how-to.ts`,
  `print-guide.ts` and `agent-brief.ts`.

## 3. When the standard design comes out different

1. Raise `CAD_VERSION` in `site/model.ts`. Keep the old version in `READABLE` if its measurements still mean the same,
   so that saved designs open, and in `SAME_STACK` only if new pieces fit a pole that already stands. A setting that
   changes its meaning gets a new name; old designs then take the new default.
2. `mise run cad:export` for the stock files, `mise run cad:render` for the pictures, `mise run assets sync` last.
3. Update `cad/README.md`, and `cad/docs/twist-lock-2.md` if the lock is described differently.
4. Write a record that says which printed parts have to be printed again.

## 4. Check

- `mise run lint:scad`, `test:core`, `test:unit` and `test:cad`, then `mise run check`.
- Parts have play, so test every fit, stop and click centred and pushed aside by the full gap in every direction. The
  first click passed centred and failed in print.
- Look at the assembled pole the right way up: water runs down from each piece into the next, and leaves hang tip down.
  Parts are printed in other positions than they are used in.
- Slice every changed part with supports off, and look at the pictures and every step of Build in the beta.
- OrcaSlicer on the command line exits with 239 and slices nothing when it cannot match process and printer. No G-code
  means no result.

## The data

**Design file:** `{schema_version: 1, cad_version, config}`. `config` has the fields of `Config` in `site/model.ts`, in
mm, except degrees, counts and switches. Input is normalised against that list, unknown fields are dropped, and text
from a user never becomes CAD code. A design from another version opens when its measurements still mean the same, but a
pole that was printed with another lock cannot be added to. Other versions are refused.

**Plan:** config, errors, warnings, dimensions, and parts as `{id, qty, size: [x, y, z], fits}`. Rust and TypeScript
give the same plan, also at the limits.

**CAD key:** `cadKey` holds everything that changes a shape, not quantities or the size of the printer. Stock files go
out only when it equals the key of the standard design. A stored cache would also need the CAD version and the engine
version.

**CAD worker:** gets `{config, parts, source}`, answers `progress`, `part`, `done` or `error`. One worker per job, one
engine per part. A kit is handed out only when every part has arrived and matches the plan. An edit that changes the key
stops the job, and late messages are ignored.
