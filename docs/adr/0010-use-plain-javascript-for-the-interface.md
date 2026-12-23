# 10. Use plain JavaScript for the interface

Date: 2026-12-22

## Status

Superseded by [ADR 60](0060-write-everything-in-typescript.md)

## Context

Leptos was considered for an all-Rust interface. The page is one form, a preview and a list of downloads, and the user
allowed JavaScript libraries.

## Decision

The interface is HTML, CSS and JavaScript modules, bundled by Vite. Three.js shows the parts and fflate writes the ZIP.
No UI framework.

## Consequences

- Few dependencies to update.
- State is updated by hand in `site/app.js`. If the grower-friendly flow (ADR 3) makes that hard to follow, revisit
  this.
