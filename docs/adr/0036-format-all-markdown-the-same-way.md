# 36. Format all Markdown the same way

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for one format for all documentation: prose within the prescribed width, and tables that line up when the
file is read as plain text. rumdl already ran, but without a line length and not on `cad/README.md` (ADR 30), and
several rules only asked each file to agree with itself.

## Decision

rumdl formats and checks every Markdown file, `cad/README.md` included. `.rumdl.toml` holds the rules:

- Prose is filled to 120 characters, the width biome, ruff and rustfmt use for code.
- Tables are padded so that their columns line up.
- Markers have one style everywhere: `#` headings, `-` lists, numbered lists that count, backtick fences, `*` emphasis.

The rest of ADR 30 stands: the CAD sources, meshes and `site/assets` are never reformatted. The copy of the hardware
README in `site/assets` follows from `mise run assets sync`.

## Consequences

- The pre-commit hook fixes the format by itself, and `mise run fix` does it for every file.
- Changing one word can rewrap the rest of its paragraph, so a diff can be longer than the change.
- A table row cannot be wrapped. Tables are exempt from the width, and one with long cells is wide. Keep cells short.
- The description at the top of a skill is metadata on one line, and also exempt.
