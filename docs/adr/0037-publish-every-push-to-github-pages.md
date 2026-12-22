# 37. Publish every push to GitHub Pages

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a public repository and a workflow that compiles the app and publishes it to GitHub Pages. The app is
static and works under a subpath (ADR 5), so Pages can host it as it is.

## Decision

`.github/workflows/publish.yml` builds the site with `mise run build` on every push to `main` and deploys `dist/`. It
installs only the four tools the build needs, at the versions in `mise.toml`. Actions are pinned to exact releases.

The page links to the source of the OpenSCAD release it ships, because publishing the engine is distributing GPL
software. A unit test keeps that link on the installed version.

## Consequences

- `main` is what growers see. The pre-push hook (ADR 13) is the gate: the workflow compiles but runs no tests.
- Someone who pushes without the hooks can publish a broken app. Running the checks in the workflow would close that.
- The app calls itself a prototype on a public page (ADR 4), and the name RHIZOME is still not cleared.
- `mise run update` does not move the actions. Look their releases up by hand.
