# 63. Keep only documents that guide work

Date: 2026-12-23

## Status

Accepted

## Context

The project started from three long documents: a design history, a handoff with architecture and backlog, and a report
of what was checked. Every change to the hardware meant correcting numbers in all three. The code, the tests and these
records already say most of it.

## Decision

Kyle asked to retire them: they were there to start the project, and we do not need to maintain them.

He also set the rule for later. We write a document only if it explains how to use or design something, states
requirements for durable work, or is a skill that makes future sessions productive.

What lasts has moved:

- What the pole must do, what nobody has checked and the physical test plan: `docs/REQUIREMENTS.md`.
- The data contract and the rules for changing a shape: the skill `change-the-cad`. That is our choice; Kyle left open
  whether they went there or into the requirements. They are only needed when someone changes the CAD.

`cad/docs/twist-lock-1-validation.md` stays, as he asked.

## Consequences

- The table of source files, the backlog and the story of the first prototypes are only in git, up to commit `e3ef4c0`.
- What passed is no longer written down by hand. `mise run check` and the workflow on GitHub show it.
- These records remain. They hold the reasons that the code cannot show.
