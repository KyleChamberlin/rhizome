# 27. Unpack native OpenSCAD after its download

Date: 2026-12-22

## Status

Accepted

## Context

ADR 11 has mise provide native OpenSCAD. The project publishes a disk image for macOS and an AppImage for Linux, and
mise unpacks neither. The user asked for tools from mise, not for this script.

## Decision

mise downloads the release and runs `scripts/install-openscad.sh` as its postinstall step. The script unpacks the
program and links it as `bin/openscad`, where mise looks for it.

## Consequences

- `mise install` is still the only command needed.
- Delete the script when a mise registry entry installs OpenSCAD by itself.
