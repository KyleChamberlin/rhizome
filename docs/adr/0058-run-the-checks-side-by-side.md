# 58. Run the checks side by side

Date: 2026-12-23

## Status

Accepted. Replaces the single job of [ADR 42](0042-publish-only-what-passed-every-test.md). Its rule stays: nothing is
published before every test has passed.

## Context

Kyle asked for faster feedback from the workflow. A run took twelve and a half minutes. All suites ran one after
another, and the browser tests alone took almost eight minutes.

Half of that was snow. The tests used the date of the day, so since the winter dress
([ADR 55](0055-dress-the-beta-for-winter-in-november-and-december.md)) nearly all of them drew snow on machines without
a graphics card. The same tests would have run differently in January.

## Decision

The way to do it is the agent's choice.

- **One build, many checks.** One job builds `dist/`. Eight jobs each run an eighth of the browser scenarios on exactly
  those files. Five more run the unit, Rust and three CAD suites and do not wait for the build. The deploy job needs all
  of them and publishes the files that were tested.
- **A fixed day.** The beta scenarios run on a day in June. Only the scenarios about the time of year set another date.
- **Only what a job needs.** The browser jobs install two tools and the small headless browser. The runner already has
  the system libraries for it.
- **The graphics card on a Mac.** Local browser tests draw with it, four beta scenarios at a time. The workflow keeps
  drawing in software, so both ways stay tested.
- `test:cad` is split into `fit`, `water` and `native`. On one machine they still run one after another, because each
  keeps every core busy.

## Consequences

- A failure shows which suite broke, and the others still finish. Each browser job keeps its own report.
- The browser jobs are uneven, because Playwright splits by number and not by time. The slowest one sets the pace.
- More machine time in total. It is free for a public repository.
- A new suite has to be added to the matrix in the workflow, or it does not hold back a release.
