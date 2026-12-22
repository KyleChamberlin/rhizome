# 14. Specify behaviour in the browser first

Date: 2026-12-22

## Status

Accepted

## Context

The user wants a top-down BDD and TDD cycle. The handoff tested a mock of the page and never the built app.

## Decision

A change starts with a Playwright scenario in `tests/e2e`, phrased as what a grower does and sees. Unit tests follow for
the rules underneath. Scenarios run against the production build under a subpath with the real CAD engine; only failures
are simulated. We write plain Playwright, without a Gherkin layer.

## Consequences

- `tests/e2e/designer.js` holds the vocabulary, so scenarios do not mention selectors.
- Every scenario also fails on an uncaught error or a request to another host.
- `mise run test:e2e --ui` and `--grep` keep the loop short.
