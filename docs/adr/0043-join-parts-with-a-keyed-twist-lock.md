# 43. Join parts with a keyed twist lock

Date: 2026-12-22

## Status

Accepted. The pieces stand the other way up since [ADR 62](0062-stand-every-piece-with-its-narrow-end-down.md).
[ADR 66](0066-tighten-the-lock-and-hold-it-with-three-springs.md) replaces the click and the gap of the lugs.

## Context

The user asked to replace the threads (ADR 8) with a twist lock, in a written brief. Threads stop at a different angle
on every printer, so closed backs did not line up, and they left little room inside thin poles.

## Decision

Anchor, base, sections and reservoir join with one connector, `twist-lock-1`: a long pilot, three lugs, a 35 degree
clockwise turn with a slight pull, an end stop and a click. One lug is wider, so there is one way in, and every locked
part faces the rear. `cad/docs/twist-lock-1.md` specifies it.

Choices the brief left open:

- The lug and its track climb together like a short thread, so the whole face carries when locked, not one corner.
- The click is a springy tongue in the pilot, not a tight fit. The rod guide moved below it to leave it free.
- Lugs keep their depth and walls at every diameter; only their arc shrinks with the pole.
- Poles from 40 mm count as usable, down from 48. The openings are as large as on a thicker pole.

This is CAD 0.2.0. Designs saved for 0.1.0 are refused with an explanation, and there is no adapter to threaded parts.

## Consequences

- Threaded parts do not fit. Commit `0cd690f` still makes them, for a comparison test.
- `mise run test:cad` tries the lock digitally: the way in, the turn, the stop, wrong angles and whole stacks.
- Nobody has printed it. The thread's strength is not a promise about the lock's.
- A new lug, angle or fixed dimension needs a new connector version.
- Not made: a reducer between diameters, and a reservoir narrower than its collar. Both were optional in the brief.
