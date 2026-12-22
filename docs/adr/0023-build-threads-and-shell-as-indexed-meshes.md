# 23. Build threads and shell as indexed meshes

Date: 2026-12-22

## Status

Accepted

## Context

Cutting each root opening and thread groove out of a solid takes hundreds of boolean operations. They are slow, and
surfaces that coincide can leave a mesh that is not closed. We inherited this choice; the user did not ask for it.

## Decision

The thread and the perforated shell are each computed as one polyhedron. Neighbouring tiles use the same point numbers
along their seam, so there is nothing to join. The lead-in chamfer of the socket is part of the thread mesh, not a
second cut on the same surface.

## Consequences

- Helpers list faces counter-clockwise seen from outside. OpenSCAD wants the opposite, so `mesh()` reverses them all,
  once.
- The index arithmetic is hard to read. `mise run test:cad` is what shows that a change kept the mesh closed.
