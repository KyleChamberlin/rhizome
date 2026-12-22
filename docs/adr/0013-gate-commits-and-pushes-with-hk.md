# 13. Gate commits and pushes with hk

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for quality hooks run by hk: the code builds, tests pass and lints are clean.

## Decision

`hk.pkl` is the single list of checks. Committing formats and lints staged files, runs the unit and Rust tests, and
checks the message. Pushing builds the site, runs the browser specs and compares meshes with native OpenSCAD.
`mise run check` runs all of it on every file.

## Consequences

- A commit takes seconds; a push takes about a minute.
- Warnings fail, so there is no backlog of tolerated findings.
- `git commit --no-verify` is not a workflow. A check that gets in the way is fixed or removed.
- There is no CI yet, so nothing enforces this for someone who skips setup.
