# 49. Let water out of the pole into the soil and the pot

Date: 2026-12-22

## Status

Accepted. Posts in the foot replace the fins since [ADR 62](0062-stand-every-piece-with-its-narrow-end-down.md).

## Context

Kyle asked for good drainage from the pole into the pot, and again through the anchor into the pot, so no water stays
behind and rots. With a rod, the top of the base closed to 0.6 mm around it and held the water above. The anchor had
three 3.5 mm drains, most holes under its plate led nowhere, and the plate could cover the hole in the pot.

## Decision

How it drains is the agent's choice.

- Three windows of up to 6 mm low in the base open into the soil. They have pointed tops and need no supports.
- In the base, three fins guide the rod instead of a closed ring.
- With a rod, the anchor has four drains of up to 8 mm beside the seat, which stays closed under the rod
  ([ADR 24](0024-drain-the-anchor-beside-the-rod-seat.md)). Without one, it has a single opening of up to 24 mm.
- Grooves under the plate join every hole to its edge.

This is CAD 0.4.0. The lock did not change, so older designs open and older sections still fit.

## Consequences

- An anchor and base printed before 0.4.0 keep the old drains. Both have to be printed again.
- `tests/drainage.py` pours water through eight assembled poles and counts gaps under 3 mm as blocked. It does not know
  about surface tension, moss or roots.
- The empty slots of each lock joint still hold up to about 1 ml. Draining them would cut into the lock.
- The windows and fins take material out of the base. Strength was not tested.
- Fine soil and roots can enter the windows. A pot without a drain hole still collects water.
