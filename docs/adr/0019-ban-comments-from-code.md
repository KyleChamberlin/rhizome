# 19. Ban comments from code

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a ban. A comment repeats the code, outlives it, or keeps a decision where nobody looks for it, and no
tool notices when it stops being true.

## Decision

Code has no comments, doc comments included. What it does goes in a name, how it behaves in a test, why it is so in a
decision record, and what is wrong with it in an issue.

These are not comments: shebangs, `#MISE`, `#USAGE`, `shellcheck`, `noqa` and `biome-ignore` directives, Python script
metadata, SPDX licence lines, docstrings printed as help, and the OpenSCAD Customizer's groups, ranges and labels.

## Consequences

- `mise run lint:comments` finds comments by syntax with ast-grep, in JavaScript, TypeScript, Rust, Python, shell, HTML,
  CSS and YAML.
- ast-grep cannot parse OpenSCAD, TOML or Pkl. The ban holds there, but only review enforces it.
- A directive can carry an explanation. The linter does not read it.
