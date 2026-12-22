# 20. Ratchet the comment count down

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a ratchet. The code had comments when the ban came. Failing on all of them at once would block every
other change; a warning would be ignored.

## Decision

`comment-baseline.json` holds the number of comments each file may have, seeded once from the count. More fails. Fewer
fails too, until `mise run lint:comments --tighten` lowers the number. Tightening never raises one, and an unlisted file may
have none. The pre-commit hook tightens and stages the file by itself.

## Consequences

- An empty baseline is a full ban.
- Moving a comment to another file counts as adding one.
- Raising a number takes a hand edit, which shows up in review.
