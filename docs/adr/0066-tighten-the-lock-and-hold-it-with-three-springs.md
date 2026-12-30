# 66. Tighten the lock and hold it with three springs

Date: 2026-12-24

## Status

Accepted. Amends [ADR 43](0043-join-parts-with-a-keyed-twist-lock.md).
[ADR 68](0068-let-the-springs-drop-with-a-snap.md) changes the shape of the bumps.

## Context

Kyle printed the lock. The parts fitted, but the click did nothing and they turned back by themselves. The bump sat on
one side, and the play of the joint let the part slide away from it. We made test pieces in three variants. The one with
three springs around the ring clicked, but he asked for springs as thick as the wall. The next pair had those, and he
found it good ([requirements](../REQUIREMENTS.md)).

A touch of play was left after the click. He asked for lugs that slot in with a gentle, gradual increase in tension,
held by the springs, and for this lock in all parts.

## Decision

Kyle asked for the three thick springs, the tightening and the change to all parts. The numbers are our choice.

- Three springs with bumps between the lugs, 3 mm thick. The slits run down to 1.5 mm from the shoulder, because a short
  spring of that thickness would be too stiff and strain the plastic too much.
- The lugs touch the tracks about 6 degrees before the end and pull 0.1 mm past that. They had stopped 0.25 mm short of
  touching. The climb over the turn is 0.6 mm instead of 0.8, so that the pull builds up more slowly.
- `lock_squeeze` replaces the setting `lock_axial_gap`. The new name keeps the old gap of a saved design out.
- The locked grooves are 0.1 mm wider than the bump instead of 0.25.
- Bottom edges are bevelled 0.7 mm. His prints had some elephant foot, which would hold the shoulders apart.
- This is `twist-lock-2`, CAD 0.8.0. Designs from before still open, because their measurements mean the same. A pole
  printed with the old lock cannot be added to.

Not chosen: lugs on springs, because two of the three then hold less when pulled, and a latch in the socket, because it
leaves gaps in the wall and would not work in the foot.

## Consequences

- **Foot, tube, sections, tank and test rings have to be printed again.** Lid and stick guide still fit.
- The tests turn the parts pushed aside in twelve directions, at nine sizes and gaps. The old lock fails them: pushed
  away from its bump it caught on almost nothing.
- The tightening has not been printed. A tenth of a millimetre is less than many printers are off by, so the test rings
  come first, and `lock_squeeze` is the setting to change.
- Six slits instead of two cut the narrow end. What that costs in strength is unknown until something is loaded.
- Lugs that stay under tension can relax over months in PETG. The click still holds the parts then.
