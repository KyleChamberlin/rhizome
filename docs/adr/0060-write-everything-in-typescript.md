# 60. Write everything in TypeScript

Date: 2026-12-23

## Status

Accepted. Supersedes [ADR 10](0010-use-plain-javascript-for-the-interface.md); amends
[ADR 9](0009-plan-in-rust-with-a-javascript-twin.md).

## Context

Kyle asked to move all JavaScript to TypeScript with as little `any` as possible. The settings, the way of checking and
dropping the unbuilt preview are the choice of the agent.

The page, its tests and three of the tasks were plain JavaScript in about 80 files. Nothing noticed a misspelt
measurement or a design from storage that was not one. A browser cannot run TypeScript, so opening `site/` without a
build cannot work any more. ADR 9 had already called dropping that preview the simplification it preferred.

## Decision

- Every script is a `.ts` file. Vite builds the page. Node 26 runs the tests and tasks as they are, by removing the
  types, so they need no build. This rules out enums, namespaces and parameter properties.
- `tsconfig.json` is strict, and stricter than `strict`: an index may miss, an optional field is not `undefined`, unused
  names are errors.
- `any` is forbidden. Biome refuses to have it written; the compiler refuses to assume it. `JSON.parse` and
  `Response.json` return `any` in the standard types, so `site/unknown-json.d.ts` adds versions that return `unknown`.
- What comes from outside, such as storage, files and other pages, is `unknown` until a function has checked it. A cast
  is for data this project made itself, such as the plan from Rust.
- `!` is forbidden too. `sure()` says what is missing.
- Types live beside the code they describe. The packages' own type files are not checked.

## Consequences

- `mise run lint:types` checks Python and TypeScript, and runs before a commit. It needs the Rust planner to be built,
  for its types.
- Opening the source without a build is gone, with its test.
- `site/model.ts` still repeats the rules of the Rust planner. Whether to drop it is a decision for the user.
