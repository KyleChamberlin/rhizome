# 62. Stand every piece with its narrow end down

Date: 2026-12-23

## Status

Accepted. Amends [ADR 43](0043-join-parts-with-a-keyed-twist-lock.md),
[ADR 48](0048-cut-the-openings-in-the-shape-of-the-plant.md),
[ADR 49](0049-let-water-out-of-the-pole-into-the-soil-and-the-pot.md) and
[ADR 53](0053-water-the-moss-with-a-wick-over-a-chimney.md).

## Context

Kyle said the sections are made right but should be put together the other way up, for two reasons. The leaf-shaped
openings then hang as leaves do. And water in the pole then runs from each piece into the next instead of out at the
joint.

He is right about the water. Each socket used to sit over the narrow end of the piece below, so water on the inside wall
ran into the gap of the lock and out at the seam. A new test follows water down the inside wall on a grid: it left at a
seam in 12 of 12 poles.

## Decision

Kyle asked for the direction. The rest is our choice, to make it possible.

- Every narrow end points down into a socket: tube into foot, section into tube, section into section, tank into the
  last section. One rule for the grower, and no piece fits the wrong way up.
- The section, the lid and the test rings do not change. They print as before and are turned over afterwards. The lock
  is still `twist-lock-1`.
- The foot gets the socket, with four posts that hold the stick. The tank gets the narrow end, with a 45 degree neck so
  that it prints without supports, and three ribs that hold the top of the stick. The tube loses its fins.
- The stick guide rests on the funnel at the bottom of each section and goes in before the moss.
- We rejected a tube with a socket at both ends on the old foot. It needs deeper soil and can be put in upside down.

## Consequences

- This is CAD 0.7.0. **Foot, tube, tank and stick guide from before do not fit this stack.** Sections, lids and test
  rings do.
- In the same test, no water reaches a seam in any of the 12 poles. That is a calculation, not a wet print.
- Soil can be 56 mm deep instead of 67.3. The standard tank holds 217 ml up to the chimney instead of 160.
- The wick has to lift water 90 mm in the standard tank instead of 68. No rate has been measured for either.
- A gap of about 4 mm shows between the tank and the pole, where the neck slopes.
- Poles saved in the beta before this can be opened, not added to: they stand the other way up.
- The changed parts and the section were sliced in OrcaSlicer 2.4.2 with supports off, for one printer. Nothing has been
  printed.
