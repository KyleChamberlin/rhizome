# 21. Keep issues in the repository

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for an issue for every known shortcut in the code. The repository has no remote and no issue tracker.

## Decision

An issue is a file, `docs/issues/NNNN-title.md`, numbered in order. It says where the shortcut is, what is wrong with it and
what we want instead. The commit that fixes it deletes the file.

## Consequences

- The files in `docs/issues` are the open issues; git holds the closed ones.
- Numbers are not reused, so an old commit message still points at one issue.
- If the project moves to a host with a tracker, move the files there and supersede this record.
