# 41. Allow small poles for test prints

Date: 2026-12-22

## Status

Accepted

## Context

The user wants to try the app and the fit with small, quick prints. The thinnest pole was 48 mm and the shortest section
51.4 mm. We inherited both limits, and no reason was recorded for them.

## Decision

Poles go down to 30 mm and sections to 39.4 mm. Pot floors go down to 40 mm to match. A "Test print" preset combines
them. The whole kit takes about 100 cm³ of plastic instead of 660.

Under 48 mm, the plan warns that a pole is for test prints and not for holding a plant. Under 51.4 mm, it warns that the
openings of a section are too small for roots. Those were the old limits.

Thread shape, pitch, engagement and gaps are the same at every diameter. 30 mm is where the rule for the opening inside
the male thread stops us, and that rule stays.

## Consequences

- Parts printed before still fit, and every design that was possible gives the same files. The CAD version stays 0.1.0.
- A small pole tests the printer, the gap settings and the assembly. It does not prove the fit of a thicker one, because
  shrinkage grows with diameter: print the coupons again at the real size.
- It says nothing about strength, wicking at full size or root access.
- `mise run test:cad` now also compares the smallest kit with native OpenSCAD. Turned to seven depths, its coupons did
  not touch in a digital check.
- The thinnest rod, 5 mm, needs a pole of more than 32 mm, so the preset has none.
