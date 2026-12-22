# 11. Provide every tool through mise

Date: 2026-12-22

## Status

Accepted

Amended by [18. Keep tasks in mise/tasks](0018-keep-tasks-in-mise-tasks.md)

## Context

The user requires all tools to come from mise. The handoff relied on global installs of Rust, wasm-pack, Python packages
and OpenSCAD, and its authors could not build it.

## Decision

`mise.toml` pins every tool to an exact version, including native OpenSCAD. Tasks are scripts in `mise-tasks/`: `#MISE`
lines hold description and dependencies, `#USAGE` lines define arguments, help and validation. npm scripts are not used.

## Consequences

- `mise install && mise run setup` prepares a machine; `mise tasks` lists what it can do.
- A task that reads `$1` instead of declaring `#USAGE` is a defect.
- There is no `mise.lock`: enabling it wrote the lock outside the repository. Exact pins cover most of the need.
- mise puts `~/.cargo/bin` first on `PATH`, so `build:core` calls the pinned wasm-bindgen by its full path.
