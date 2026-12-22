# 31. Run the slow checks through a hook of their own

Date: 2026-12-22

## Status

Accepted

## Context

`mise run check` must run the browser specs and the mesh comparison on every file. hk limits a pre-push run to the
pushed files, even with `--all`, so with nothing to push it checked nothing. The user did not ask for this.

## Decision

`hk.pkl` defines the slow checks once. The `pre-push` hook uses them, and so does `acceptance`, a hook that git does not
know. `mise run check` calls it with `hk run acceptance --all`.

## Consequences

- Both lists are the same by construction.
- If hk makes `--all` work for pre-push, remove the extra hook.
