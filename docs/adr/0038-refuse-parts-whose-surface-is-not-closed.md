# 38. Refuse parts whose surface is not closed

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for the open issues to be fixed. The browser checked the length and outer size of a generated file, so a
part with a hole or a flipped face reached the grower as a finished kit (issue 2). A slicer guesses how to fill it.

## Decision

The browser accepts a generated part only when every edge belongs to exactly two triangles that run along it in opposite
directions. This is the test `mise run test:cad` applies. One bad part fails the whole kit (ADR 7), and the message
names the part and suggests changing a measurement slightly.

We do not repair meshes. A repair guesses at the shape of a part that has to fit another.

## Consequences

- The check runs in the worker, after collapsed triangles are dropped (ADR 17), so the page stays responsive.
- A closed surface is not proof that a part prints, fits or holds.
- Stock files are not checked in the browser; a unit test checks them before they ship.
