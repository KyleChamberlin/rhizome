# 42. Publish only what passed every test

Date: 2026-12-22

## Status

Amended by [ADR 58](0058-run-the-checks-side-by-side.md): several jobs instead of one

## Context

The user asked for the test suite to run in the workflow and to pass before anything is published. ADR 37 left testing
to the pre-push hook, so a push without the hooks could publish a broken app.

## Decision

One job runs `mise run test`: the unit, Rust, CAD and browser suites. Only when all pass does it hand over `dist/`, the
same files the browser suite just used, and only then does the deploy job start. Nothing is built again in between.

Suites run one after another, because the CAD comparison and the browser tests both keep every core busy. A failed run
keeps the Playwright report for download. Runs started by hand on another branch test but never deploy.

This replaces the sentence in ADR 37 that the workflow runs no tests.

## Consequences

- A broken commit on `main` leaves the last good version online.
- Publishing takes about four minutes instead of one.
- The suites now run on Linux too. The first run showed that our OpenSCAD installation never worked there.
- Formatting and lint checks stay in the hooks (ADR 13); they do not hold back a release.
- A new tool that a test needs must be added to `install_args` in the workflow, or the run fails.
