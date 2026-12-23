# 44. Lead reservoir water into the bore of the pole

Date: 2026-12-22

## Status

Superseded by [ADR 53](0053-water-the-moss-with-a-wick-over-a-chimney.md). The 3 mm floor and the volume of the actual
chamber remain.

## Context

The brief asked that wick holes open inside the pole and that no water collects in the lock. In CAD 0.1.0 the holes came
out above the rim of the male part, over the joint. The floor was 3 mm thick measured upwards, about 2 mm square to its
slope.

## Decision

The holes slope from a raised trough at the wall, through the cone, and come out inside the bore. The floor is 3 mm
square to its slope. The planner reports the volume of the actual chamber, and separately the usable volume with 10 mm
left free.

A lip under the cone would stop water from creeping outwards. Its lowest edge would have to be printed in mid-air, and a
layer check showed exactly that, so we left it out.

## Consequences

- Every hole needs a wick or a plug; the guide says so. The leak test must look for water creeping to the joint.
- The lowest reservoir is about 0.5 mm taller at 65 mm, and the trough is wide enough to clean.
- Thin poles hold little: about 50 mL usable in the 40 mm preset. The user prefers a taller cap to a flatter cone.
