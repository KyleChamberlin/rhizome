# 65. Write down how we work together

Date: 2026-12-23

## Status

Accepted. Changes who decides about pushing in [ADR 35](0035-route-work-with-an-ask-kyle-skill.md).

## Context

Kyle asked for a review of our first two days, 52 messages in one session, and for changes that keep later sessions
working the way we do now. He approved all of the proposal.

Rules in `AGENTS.md` or behind a hook held. Rules that were only in the chat did not: he asked for a detailed task list,
and by the second day there was none. "Status?" never got a status. Our skill said that only he decides about pushing,
long after he had asked for every finished piece to be pushed.

4 of 30 releases failed on GitHub after passing on his Mac, all in browser tests. A click that passed its test did not
hold in print, because the test only tried centred parts.

## Decision

- `AGENTS.md` says how to work with Kyle. A lasting rule from the chat goes there, or into a skill, in the same session.
- Finished work is pushed without asking. It is done when the workflow is green and `mise run test:live` passes.
- Two new skills: `test-print` for trying a shape on the printer before it goes into the CAD file, and
  `browser-scenarios` for tests that also pass on a slower computer.
- `mise run test:e2e` takes `--browser` and `--slow`, and `test:live` replaces the temporary configs. How they work is
  our choice.
- Fits are tested with the parts pushed aside as well.

## Consequences

- `AGENTS.md` costs every session a few more lines. A rule that a hook can check should move there.
- `--slow` finds tests that depend on speed. It does not find those that depend on the fonts of Linux.
- A long session forgets. A new piece of work starts in a new one.
