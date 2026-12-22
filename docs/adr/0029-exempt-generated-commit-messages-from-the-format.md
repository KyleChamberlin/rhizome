# 29. Exempt generated commit messages from the format

Date: 2026-12-22

## Status

Accepted

## Context

ADR 16 sets the format of commit messages. Git writes some messages itself, and autosquash looks for its own prefixes.
The user did not ask for this exception.

## Decision

The commit-msg hook accepts any message that starts with `Merge`, `Revert`, `fixup!`, `squash!` or `amend!`.

## Consequences

- Merging, reverting and autosquash work without `--no-verify`.
- Fixup commits are to be squashed before anyone else reads them. The hook does not check that.
