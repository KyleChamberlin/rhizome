# 17. Check exported meshes against native OpenSCAD

Date: 2026-12-22

## Status

Accepted

## Context

The browser's OpenSCAD is a different build with a different geometry backend from the desktop one that produced the
validated files. Its first lid contained 24 collapsed triangles, which mesh checkers report as holes.

## Decision

The export path removes triangles that collapse when coordinates are rounded to 32 bits. `mise run test:cad` then
renders all eight parts of a non-standard design in both engines. Each must be a single closed solid, with the same
bounds within 0.01 mm and the same volume within 0.1%.

## Consequences

- We compare shape, not bytes; the engines triangulate differently.
- One design is covered. The 50 mm and 80 mm poles are only generated and measured in the browser specs.
