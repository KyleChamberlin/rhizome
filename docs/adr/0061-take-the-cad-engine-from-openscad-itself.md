# 61. Take the CAD engine from OpenSCAD itself

Date: 2026-12-23

## Status

Accepted

## Context

Kyle asked to bring every dependency to its newest version. Where one had blocked another for more than a month, he
wanted alternatives reviewed and a working one put in its place.

Only one did. The page got OpenSCAD from the npm package `@lofcz/openscad-wasm`. It holds a development build from 3
September 2026, comes from a single maintainer and has not changed since. OpenSCAD publishes its own WebAssembly builds
now, signed and with checksums. The other packages on npm are older, for Node only, or name no source.

## Decision

- The engine is the WebAssembly build that OpenSCAD publishes with its release. `mise.toml` names version, address and
  checksum. `mise run build:engine` puts it in `site/vendor/openscad`, beside our description of its types and the text
  of its licence.
- The version is 2026.11-RC1. It is a release candidate, but no stable release has a WebAssembly build: the last one is
  from 2021. The build we had was a development build, so this is a step towards stable.
- The native OpenSCAD that checks the meshes stays at 2021.01, its newest stable release. It shares less code with the
  browser's engine that way, which makes it a better witness
  ([ADR 17](0017-check-exported-meshes-against-native-openscad.md)).

## Consequences

- Both engines made 45 parts from all presets and leaf shapes: the same number of triangles and the same bounds, with
  volumes equal to 13 digits. The new one took 5% less time.
- The page links to the release that holds the source of exactly this engine, and carries the licence itself. The npm
  package used to bring that along unnoticed.
- `mise run update` does not move the engine. The `newest-versions` skill says to look it up.
- The npm package had a patch for fonts and brought the MCAD library. The model uses neither text nor MCAD. A model that
  does needs another look.
- When 2026.11 is final, both engines should move to it. The check then compares two builds of nearly the same code, so
  the choice of witness has to be made again.
