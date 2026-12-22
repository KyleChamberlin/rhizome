# 33. Lint OpenSCAD with sca2d

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a lint for OpenSCAD files in the hk suite. OpenSCAD itself finds an unknown name only when it runs
that line, and version 2021.01 exits with success even after a failed assertion. ADR 30 kept linters away from the CAD
sources.

## Decision

The `scad` hook step runs `mise run lint:scad`, which analyses every `.scad` file under `cad/` with sca2d. Any finding
fails, warnings included. It only reports, so the files are still never reformatted; the rest of ADR 30 stands.

Four kinds of advice are switched off: docstrings, because comments are banned (ADR 19); upper-case globals, because
their names are the Customizer's and the app's parameters; and braces around a single child and limits on expression
length, because the geometry is written that way throughout.

## Consequences

- Unknown and unused names, wrong arguments and leftover debug modifiers stop a commit.
- sca2d does not run the model. Failed assertions and wrong shapes are found by `mise run test:cad`, before a push.
- It does not count comments. In OpenSCAD that ban still depends on review.
