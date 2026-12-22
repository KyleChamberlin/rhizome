---
name: commit-messages
description: Write commits and commit messages for this repository. Use before every commit, squash, reword or pull-request title. Conventional commits (feat:, fix:, chore: and the like) are forbidden.
---

# Commit messages

NEVER use conventional commits. No `feat:`, `fix(cad):`, `chore!:` or any other `type:` prefix, even when older history
or a tool's default suggests it.

## When to commit

- Commit at every GREEN: a failing test (RED) now passes, with the fast checks green.
- Commit again when a refactor is back to GREEN. Keep it apart from the behaviour change.
- Never commit RED. One commit holds one idea, with its test.

## Format

Follow Tim Pope's
[note about git commit messages](https://tbaggery.com/2008/04/19/a-note-about-git-commit-messages.html):

- Subject: imperative mood, capitalised, at most 50 characters, no full stop. It completes "If applied, this commit will
  ...".
- One blank line, then a body wrapped at 72 characters.
- The body says why, and what was wrong before. The diff already shows how. Leave it out when the subject says it all.

```text
Reject rods wider than the connector

A 12 mm rod passed validation on a 50 mm pole, but the thread left no
wall around it. Stop at planning time, before the kit is generated.
```

| Instead of                        | Write                                  |
| --------------------------------- | -------------------------------------- |
| `feat: add rod validation`        | `Reject rods wider than the connector` |
| `fix(cad): lid mesh`              | `Drop zero-area triangles from meshes` |
| `Updated tests.`                  | `Cover cancelling a running kit`       |

The commit-msg hook runs `mise run lint:commit-message` and rejects what it can detect. Mood and usefulness are up to
you.
