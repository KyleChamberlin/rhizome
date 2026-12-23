# 53. Water the moss with a wick over a chimney

Date: 2026-12-22

## Status

Accepted. Supersedes [ADR 44](0044-lead-reservoir-water-into-the-bore-of-the-pole.md). Sizes amended by
[ADR 62](0062-stand-every-piece-with-its-narrow-end-down.md).

## Context

Asked how many wicks the tank needs, Kyle said he did not know, and that we need a solution that lets the water drip
slowly. The tank had three 2.4 mm holes at the bottom of the water. A cord in such a hole does not seal it: all the
water stands above it and runs past, and an unused hole needs a plug that the kit does not have.

## Decision

The solution is the agent's proposal.

- No hole goes through the wet floor. A tube with a bore of 6 mm, the chimney, stands on the cone and ends 10 mm below
  the rim.
- A wick hangs over its top, one end in the water and one on the moss. Only what the cord lifts gets out. A thinner cord
  or a second one changes the rate.
- An empty chimney lets nothing through. Water above its top runs into the moss in the middle of the pole.

Considered: a tighter cord in the old holes (depends on how it is pushed in), a printed valve (too fine for a 0.4 mm
nozzle, and it clogs), bought drippers (made for the pressure of a garden hose), and an airtight tank with a small
outlet (prints and a push-on lid are not airtight).

## Consequences

- **No rate has been measured.** Rough numbers for a 3 mm cord are 1 to 10 ml an hour, so a standard tank of 160 ml
  would last from most of a day to about a week. The guide asks the grower to try it over a glass first.
- The cord matters. Published tests have wicks lifting water from 4 cm (woven cotton) to 25 cm (washed braided nylon). A
  standard tank needs 7 cm. In a tall tank the last water may stay.
- The tank holds 3 ml less. The lowest tank and the lock are unchanged, so a new tank fits a pole printed since 0.2.0.
  This is CAD 0.5.0. Tanks printed before it still have the holes.
- The chimney is 10 mm thick and prints without supports, standing on the cone. In a very tall tank it is a thin tower,
  which has not been tried.
- A test for seven poles finds any opening below the water line and checks that the wick has a free path.
