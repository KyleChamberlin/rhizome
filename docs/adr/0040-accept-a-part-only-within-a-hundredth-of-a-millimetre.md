# 40. Accept a part only within a hundredth of a millimetre

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for the open issues to be fixed. The app and `mise run test:cad` each accepted a part up to 0.6 mm off
its planned size (issue 4). The default thread gap is 0.35 mm, so a part could be wrong by more than the whole gap and
still be handed out.

## Decision

`SIZE_TOLERANCE_MM` in `site/stl.js` is 0.01 mm. The app, the unit tests and `mise run test:cad` all use it, for the
size against the plan and for the browser's mesh against native OpenSCAD.

The value was measured. Over 753 parts of 100 varied designs the largest difference from the plan was 0.000002 mm, and
0.00001 mm in the stock files. That is the rounding of an STL's 32-bit numbers.

## Consequences

- A tenth of a millimetre too much is refused, with the name of the part.
- This is about the file. A printer adds errors of its own that are far larger; the fit coupons are for those.
- A shape whose outer size is not exact, such as a circle with a facet count that four does not divide, now fails. Give
  the plan the true size; do not raise the tolerance.
