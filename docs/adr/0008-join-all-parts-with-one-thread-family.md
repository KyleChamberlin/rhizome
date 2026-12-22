# 8. Join all parts with one thread family

Date: 2026-12-22

## Status

Superseded by [43. Join parts with a keyed twist lock](0043-join-parts-with-a-keyed-twist-lock.md)

## Context

Poles need to grow with the plant, and printers differ in how tightly parts fit.

## Decision

Every part of a stack shares one pole diameter and one coarse trapezoidal thread. Heights are counted from shoulder to
shoulder, so the 18 mm of thread hidden in the next part never counts. Fit is tuned with the gap settings and two small
coupons, never by scaling an STL.

## Consequences

- A printed section is 18 mm taller than the height it adds.
- Changing thread shape, pitch, turns or gap rules breaks compatibility with printed parts. It needs a new CAD version
  and a new record.
- Threads stop at a slightly different angle on each printer, so a closed back may not line up between sections.
