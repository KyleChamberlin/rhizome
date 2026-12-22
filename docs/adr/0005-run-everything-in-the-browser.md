# 5. Run everything in the browser

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a lightweight static web app without a backend.

## Decision

The site is static files. Planning, CAD, preview and packaging all run on the visitor's device. There are no accounts, keys,
telemetry or requests to other hosts; the browser specs fail on any such request.

## Consequences

- It can be hosted anywhere, including under a subpath, and designs stay private.
- The first custom kit downloads about 20 MB before compression, mostly the CAD engine and its fonts.
- Saving a design means downloading a file.
- The CAD engine is GPL-licensed. Its obligations must be reviewed before the site is published.
