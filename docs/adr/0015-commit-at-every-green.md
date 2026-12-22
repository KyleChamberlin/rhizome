# 15. Commit at every green

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for small atomic commits that follow the TDD cycle.

## Decision

RED: write a test and see it fail for the expected reason. GREEN: make it pass, then commit. Refactor: once the tests are
green again, commit separately.

## Consequences

- Every commit passes the hooks, so any of them can be reverted or bisected.
- A test that has never been seen failing proves little; break the code briefly if the behaviour already exists.
- RED is never committed.
