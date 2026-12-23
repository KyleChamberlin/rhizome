# 9. Plan in Rust with a JavaScript twin

Date: 2026-12-22

## Status

Accepted. The unbuilt preview was dropped by [ADR 60](0060-write-everything-in-typescript.md). Both planners stay.

## Context

The user prefers Rust. The handoff has the dimension rules in Rust for the built app, and again in JavaScript for
opening `site/` without a build. The CAD file asserts them a third time. We inherited this; the user did not ask for the
twin.

## Decision

Keep both planners for now. `tests/planner-fixtures.json` holds the expected plans, and both must reproduce it before a
commit is accepted.

## Consequences

- A rule change touches three places and the fixtures.
- With mise, building takes one command, so the unbuilt preview no longer earns its keep. Dropping it and the JavaScript
  planner is the preferred simplification, pending the user's agreement.
