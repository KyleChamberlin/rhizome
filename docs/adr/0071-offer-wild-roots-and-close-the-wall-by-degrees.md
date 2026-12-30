# 71. Offer wild roots, and close the wall by degrees

Date: 2026-12-30

## Status

Accepted. Amends [ADR 48](0048-cut-the-openings-in-the-shape-of-the-plant.md).

## Context

Kyle asked for a section to choose the pattern of the pole. The leaf of the plant stays the first choice. Beside it he
wants an organic pattern without leaves, with less material and more open space for roots. He asked for settings for
empty space, support, and how much of the way round is closed, from nothing to everything, with a warning but no stop
when less than 10% is open.

## Decision

Kyle asked for all of that. How it works, the names and the numbers are our choice.

- `wall_pattern` is 0 for leaves and 1 for **wild roots**: branches that climb, split and join like the roots of a
  strangler fig. It is not a leaf shape, because the potting mix follows the plant
  ([ADR 69](0069-say-what-to-fill-the-pot-with-and-where-to-buy-it.md)).
- The pattern is made of cells in the same surface as the leaves, every other row moved by half a cell. The pattern
  number decides how far each fork wanders, so a design always gives the same roots.
- **Every branch climbs steeper than 45 degrees** ([ADR 22](0022-shape-every-part-to-print-without-supports.md)). The
  CAD file lets the forks wander as far as that allows and calms them until it holds.
- Empty space is the width of the openings, 10 to 35 mm, and support the width of the branches, 3 to 8 mm. We start with
  22 and 5. Leaves keep fixed sizes, because their outline was tuned to them.
- `closed_back_deg` now goes from 0 to 360 and is exact. It closed whole columns before, 45 degrees at a time on the
  standard pole. The openings share out what is left, so none is cut in half. In the app it is a percentage.
- Above 90% there is a warning. In the last few percent no opening fits, and the wall closes completely. The app says
  so.

This is CAD 0.10.0. The lock and the standard parts did not change, so parts from 0.9.0 fit.

## Consequences

- With wild roots about half of a standard section is open, with leaves about a quarter. The section takes about a
  quarter less plastic.
- **It is weaker, and nobody has tested by how much.** Nothing with wild roots has been printed yet.
- A design with a closed back gets slightly other openings than before. New sections for such a pole fit, but their
  openings do not line up exactly with the old ones.
- `tests/wall-openings.test.ts` checks slopes, branches and what is closed. `tests/leaf-openings.cad.ts` holds the live
  sketch to the CAD file.
- The finest pattern on the largest pole takes the browser about 15 seconds per section.
