# 22. Shape every part to print without supports

Date: 2026-12-22

## Status

Accepted

## Context

The user wants parts that print without supports: a grower should not have to cut them out of a thread or a tank. The
CAD file followed rules for this that were only written in its comments.

## Decision

Every part is modelled in the position it prints in, and surfaces are meant to lean out no more than about 45 degrees.

- Thread flanks rise at about 45 degrees.
- The reservoir floor is a cone, not a flat ceiling over the socket. It closes 0.92 mm per mm of height; more than 1
  would pass 45 degrees. The matching cone inside sends water to the trough around it.
- The lid prints top face down and is turned over for use.
- Where a ceiling cannot be avoided it is a short bridge, such as the 3.5 mm channels under the anchor.

## Consequences

- The cone costs reservoir volume and sets its minimum height.
- This is a design rule, not a result. Nothing has been sliced or printed (ADR 4).
