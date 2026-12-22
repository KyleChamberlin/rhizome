# 30. Leave released CAD files and prose unformatted

Date: 2026-12-22

## Status

Accepted

## Context

Formatters rewrite whole files. The CAD sources, stock meshes and hardware documents are a release with recorded checks,
and `site/assets` has to match them exactly. The user did not ask for this limit.

## Decision

The formatters and linters skip the CAD sources, documents and meshes in `cad/` and all of `site/assets/`. The Python
scripts in `cad/tools` are formatted like any other. Markdown is linted, but not for line length: the older documents
have one line per paragraph, and wrapping them would bury real changes.

## Consequences

- A change to `cad/rhizome.scad` shows only what somebody meant to change.
- Layout and spelling mistakes in those files are found by readers.
