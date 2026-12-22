# 3. Serve growers who have never 3D printed

Date: 2026-12-22

## Status

Accepted

## Context

The user's wife should be able to enter the dimensions of a pot, and perhaps a plant, and get files that are ready for a
slicer. She has no 3D-printing knowledge. The app we inherited was written for makers.

## Decision

A grower who can use a tape measure is the primary user. Ask only for what they can measure, choose everything else, and
explain problems in their terms. CAD settings stay available, but out of the way. Behaviour specs are written from this
person's point of view.

## Consequences

- Defaults must be good enough to print without being understood.
- The current page falls short: it still leads with terms such as thread gap, soil line and fit coupon. Closing that gap
  is the next product work.
