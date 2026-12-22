# 6. Keep rhizome.scad as the only geometry source

Date: 2026-12-22

## Status

Accepted

## Context

The hardware existed as an OpenSCAD model before the app. A second geometry implementation would drift from it, and Rust
CAD kernels are unproven for these shapes.

## Decision

`cad/rhizome.scad` defines every solid. The browser runs that same file through OpenSCAD compiled to WebAssembly, passing
validated numbers and booleans as overrides. No other code builds or scales geometry, and nobody edits an STL by hand.

## Consequences

- Makers can still open the model in desktop OpenSCAD.
- User text never becomes CAD code.
- `site/assets` mirrors `cad/`; the `assets` hook step fails when they differ.
- Replacing the engine means reproducing the whole part family first.
