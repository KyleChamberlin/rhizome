# 48. Cut the openings in the shape of the plant

Date: 2026-12-22

## Status

Accepted. The leaves hang tip down in use since [ADR 62](0062-stand-every-piece-with-its-narrow-end-down.md).
[ADR 71](0071-offer-wild-roots-and-close-the-wall-by-degrees.md) adds a pattern without leaves.

## Context

Kyle asked for root openings shaped like the leaf of the plant that will climb the pole, and random leaves when nobody
chooses one. Until now every opening was the same pointed leaf.

## Decision

How it works is the agent's choice.

- `leaf_shape` in `cad/rhizome.scad` selects the classic leaf (0), one of seven plants (1 to 7) or a mix (8). In a mix,
  the pattern number decides which leaf goes where.
- Leaves stand tip up, so each opening closes like a pointed arch. No ceiling is flatter than 45 degrees
  ([ADR 22](0022-shape-every-part-to-print-without-supports.md)). Lobes are shallower than on the real plant for that
  reason.
- At the thinnest level around the pole, at least as much wall is left as in the classic default pole.
- Hearts get shorter rows, because a tall narrow heart does not read as one.
- In the beta the plant sets the shape, and "Surprise me" is the first choice and gives the mix. The classic page has a
  list and starts with the classic leaf, so the stock files stay the standard kit.
- Adding to a printed pole keeps its openings.

This is CAD 0.3.0. The lock did not change, so designs from 0.2.0 are read as they are, with the classic leaf.

## Consequences

- The choice of plant now changes the files. That replaces "the picture only" in
  [ADR 46](0046-draw-the-plant-the-grower-has.md).
- On the standard pole the openings add up to 0.93 to 1.08 times the area of the classic leaf. On very thin and very
  wide poles with short sections, hearts open up to about 1.7 times as much. Strength was not tested for any shape.
- `tests/leaf-openings.cad.mjs` measures ceilings, walls, open area and folded triangles in the CAD outline, on four
  poles, and holds the live sketch to the CAD file. Nothing was sliced or printed.
- A new plant needs a row in `leaf_forms` and in `site/beta/openings.js`, and a number in the planner limits.
