# 12. Move to the newest releases eagerly

Date: 2026-12-22

## Status

Accepted

## Context

The user wants dependencies and tools at their newest release. The handoff pinned Vite 7.2.2, which had 12 known
advisories.

## Decision

`mise run update` moves tools, npm, Cargo and Python packages to their newest releases in one go. Versions stay exact
and lockfiles are committed. The full `mise run check` decides whether an update is kept.

## Consequences

- Updates stay small because they are frequent.
- The behaviour specs and the mesh comparison have to be strong enough to catch a bad release.
- The wasm-bindgen crate and CLI must move together; `core/Cargo.toml` and `mise.toml` both name the version.
