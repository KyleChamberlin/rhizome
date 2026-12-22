# 16. Forbid conventional commits

Date: 2026-12-22

## Status

Accepted

## Context

The user does not want conventional commits. A `feat:` or `fix(cad):` prefix spends a short subject on something the
diff already shows. Agents use them unless told otherwise.

## Decision

Messages follow Tim Pope's [note](https://tbaggery.com/2008/04/19/a-note-about-git-commit-messages.html): a capitalised,
imperative subject of at most 50 characters, a blank line, and a body wrapped at 72 that says why. Prefixes of the form
`type:` or `type(scope):` are rejected.

## Consequences

- The commit-msg hook enforces the format; `.agents/skills/commit-messages` teaches it to agents.
- Changelogs and version bumps cannot be generated from prefixes. We do not need that.
- The first commits, from `d934fee` to `539a5a0`, predate this record.
