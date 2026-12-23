# 1. Record architecture decisions

Date: 2026-12-22

## Status

Accepted

## Context

The project came from a handoff in which user requirements, prototype choices and open ideas sat together in long
documents. Later contributors, human or agent, could not tell which was which.

## Decision

We record product, architecture and engineering decisions here, one per file, with
[adr-tools](https://github.com/npryce/adr-tools): `mise exec -- adr new <title>`. A record has at most 75 lines; the
`adrs` hook step enforces it. Each record says whether the user asked for it.

## Consequences

An accepted record is not rewritten when we change our minds. A new one supersedes it (`adr new -s <number>`). The long
documents are gone since [ADR 63](0063-keep-only-documents-that-guide-work.md); git keeps them.
