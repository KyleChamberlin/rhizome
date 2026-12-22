# 28. Keep updates inside the repository

Date: 2026-12-22

## Status

Accepted

## Context

`mise run update` (ADR 12) bumps versions with `mise upgrade --bump`. mise also reads configuration from every parent
directory, so the command would also change versions that other projects use. The user did not ask for this limit.

## Decision

The task sets `MISE_CEILING_PATHS` to the parent of the repository and passes `--no-global`. mise then sees only the
configuration in this repository.

## Consequences

- An update changes nothing outside the repository.
- Tools that a contributor configures elsewhere are not updated here.
