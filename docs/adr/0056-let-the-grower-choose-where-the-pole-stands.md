# 56. Let the grower choose where the pole stands

Date: 2026-12-23

## Status

Accepted

## Context

The pole always stood near the edge of the pot. Kyle asked for a control on the foot: centred or offset. Offset is the
default and has to clear the lip of the pot.

## Decision

Kyle chose the two positions and the default. The rest is the agent's choice.

- The Pot step asks "Where the pole stands": near the edge or in the middle. The classic page has the same choice. There
  is nothing in between, because nobody measures that.
- It is stored as `anchor_bias`, the name it already had in the CAD file: 1 for the edge, 0 for the middle. Designs
  without it mean the edge, so older ones do not change.
- Near the edge, the pole keeps 5 mm from the floor's edge or the lip, whichever is narrower. This rule was there
  already; now a test holds it for many pots, and the app says how much room there is.
- With a stick in the middle, the closed seat under it would cover the drain hole of the pot. When the seat is this
  close to the middle, the grooves run on underneath and the seat is 2 mm higher, so 3 mm of plastic stays below.

## Consequences

- This is CAD 0.6.0. The standard parts have exactly the same shape as before, and the lock did not change.
- A foot that is smaller than the floor can slide. The 5 mm only hold when it lies in the middle of the floor, so the
  building step says to put it there.
- Someone who adds to a printed pole cannot choose: the foot is already in the pot.
- The planners refuse values between 0 and 1. The CAD file still takes them.
