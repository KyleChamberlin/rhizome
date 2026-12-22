# 39. Hold every copy of the dimension rules to one table

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for the open issues to be fixed. The dimension rules are written in Rust, JavaScript and the CAD file
(issue 1), and nothing compared the first two with the third. Looking for differences turned up two. A rod of exactly
the largest size passed the planner and was refused by the CAD file in 29 of 30 pole sizes, because the two round
differently. And the smallest reservoir the app named was often one it refused, because it was rounded only for display.

## Decision

`tests/dimension-limits.json` lists each limit with a size just inside and one just outside. Rust, JavaScript and the
CAD file must each accept the first and refuse the second. The CAD file answers through the engine the browser uses. For
the three presets, the dimensions the CAD file prints must also equal the plan.

The planner gives smallest sizes in tenths of a millimetre, rounded up, and stops a millionth short of the largest rod.
It may be stricter than the CAD file, never looser.

Generating one copy from another would need a build step in the CAD file, which makers open directly in OpenSCAD.

## Consequences

- Changing a limit in one place fails the unit tests until all copies and the table agree.
- A new rule is protected only once it is in the table.
- Smallest sizes moved up by at most 0.1 mm. No part changes shape.
- Dropping the JavaScript planner (ADR 9) is still the better simplification, and still Kyle's decision.
