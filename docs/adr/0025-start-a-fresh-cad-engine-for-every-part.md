# 25. Start a fresh CAD engine for every part

Date: 2026-12-22

## Status

Accepted

## Context

OpenSCAD compiled to WebAssembly keeps its state in globals and is written to run once. Reusing one instance for several
parts depends on it cleaning up after itself. We inherited this choice; the user did not ask for it.

## Decision

`renderPart` creates a new engine for each part and drops it afterwards.

## Consequences

- A part cannot be affected by the one before it.
- Each part pays the start-up cost again.
- The mesh comparison runs the same code under Node, which cannot fetch `file://` addresses. `tests/custom-design.mjs`
  therefore reads the engine from disk and hands it over.
