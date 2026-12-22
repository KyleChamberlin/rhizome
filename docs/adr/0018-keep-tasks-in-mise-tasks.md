# 18. Keep tasks in mise/tasks

Date: 2026-12-22

## Status

Accepted

Amends [11. Provide every tool through mise](0011-provide-every-tool-through-mise.md)

## Context

The user asks for every repeatable command to be a file task under `mise/tasks`. ADR 11 put them in `mise-tasks/`,
another place mise looks by default.

## Decision

Tasks live in `mise/tasks/`. The rest of ADR 11 stands: `#MISE` lines hold metadata and `#USAGE` lines define arguments.

## Consequences

- Task names do not change.
- One place only: a script in `mise-tasks/` would still run, so do not recreate that directory.
