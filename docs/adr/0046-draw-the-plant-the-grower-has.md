# 46. Draw the plant the grower has

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked to let people say which plant will climb the pole, and to show that plant. He named the first six, and
*Philodendron verrucosum* a little later. He also asked for the top leaves to get huge when the pole gets taller.

## Decision

- The first step of the beta asks for the plant: Monstera, blue star fern, dragon tail, silver monstera, golden pothos,
  elephant ear philodendron or Verrucosum.
- Each plant has three ages of leaf. Height on the pole decides the age and the size, so a taller pole grows bigger
  leaves at the top.
- (Changed by [ADR 48](0048-cut-the-openings-in-the-shape-of-the-plant.md).) The choice changes the picture only, and
  the page says so. It is not in the design file or the kit.
- The browser remembers the last plant.

## Consequences

- A new plant is one entry in `site/beta/species.js`. A leaf with a new outline also needs a few lines in
  `site/beta/leaves.js`.
- The leaves are drawn to be recognised. Shapes, sizes and growth were not checked by a botanist.
- The plant does not change our advice yet. A heavy philodendron may need a thicker pole than a pothos, and nothing says
  so.
