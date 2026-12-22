# 1. Dimension rules are copied by hand

## Where

`plan` in `core/src/lib.rs`, `referencePlan` in `site/model.js`, and the assertions in `cad/rhizome.scad`.

## What is wrong

The same constants, such as the 6.4 mm from pole surface to thread root and the 0.92 vault slope, are typed into all three
files. `tests/planner-fixtures.json` keeps Rust and JavaScript equal. Nothing compares either with the CAD file beyond the
sizes of one design in `mise run test:cad`, so a minimum height or wall rule can drift. The app would then accept a design
that OpenSCAD refuses, or refuse one that prints.

## What we want

One source for the constants, or a test that fails when a limit in the planner differs from the one in the CAD file.
Dropping the JavaScript planner (ADR 9) removes one copy.
