# 68. Let the springs drop with a snap

Date: 2026-12-30

## Status

Accepted. Amends [ADR 66](0066-tighten-the-lock-and-hold-it-with-three-springs.md).

## Context

Kyle found the tightened lock snug and well held, but it did not click in a satisfying way. He asked for a better click
without giving up any of the fit. The round bumps let the springs down over about three degrees, just while the lugs
tightened, so nothing dropped suddenly.

He printed two versions at 45 mm that changed only the back of the bumps. Three bumps with a back of 45 degrees "worked
great". One with a back of 60 degrees was a little too tight and did not fully seat.

## Decision

Kyle chose the three bumps and asked for them on the site. How they change with the diameter is our choice.

- The front of each bump stays round. The back is steep, and the locked groove has a steep edge to match. Lugs, tracks,
  gaps and springs stay as they are.
- The bumps drop 2 degrees before the end on every pole from 45 mm up. The version that failed dropped at 1.4 degrees,
  when the lugs had built up three quarters of their pull. Copied unchanged to 65 mm, the version that worked would drop
  at 1.3 degrees.
- To keep those 2 degrees on thicker poles, the back gets less steep, down to 35 degrees. That also keeps the force in
  the hand about the same. Above 57 mm the groove gets wider behind the bump instead, because a flatter back would no
  longer snap.
- This is `twist-lock-3`, CAD 0.9.0. Saved designs still open.

Not chosen: thinner springs, which Kyle found flimsy, and a separate clicking finger, which needs more slits in the
narrow end.

## Consequences

- **Foot, tube, sections, tank and test rings from before have to be printed again.** Lid and stick guide still fit. On
  paper a pole of CAD 0.8.0 nearly fits. If that mix clicks in print, such a pole can be added to.
- Turning a joint open takes more force, by calculation two to three times as much from the springs.
- The tests now check when the springs drop, at nine sizes and gaps.
- Only 45 mm has been printed. For other sizes the test rings come first.
