# 34. Take versions only from official release channels

Date: 2026-12-22

## Status

Accepted

## Context

The user wants every dependency at its newest possible version, looked up and never recalled. Agents tend to write down the
versions they were trained on. ADR 12 covers updating what we have; nothing covered what we add.

## Decision

Before a library, framework, tool, SDK or runtime is added or updated, its newest stable release is looked up at the official
source, and exactly that version is pinned. The `newest-versions` skill lists the sources. If the newest version does not
work here, the user decides; nobody falls back to an older one on their own.

## Consequences

- A package manager's own answer is not enough. On the day of this record pnpm held back releases less than a day old without
  saying so, and `mise latest` named an older biome than the one released.
- pnpm's delay protects against hijacked packages, so it stays on. Asking for an exact version adds an exception for that
  version alone. `mise run update` can therefore be a day behind on npm packages.
- No hook checks this. Releases appear at any moment, so a hook would need the network and stop commits that have nothing to
  do with them.
- `mise run check` has to be strong enough to judge a release nobody else has tried yet.
