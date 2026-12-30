# RHIZOME Designer

A static web app that turns the measurements of a plant pot into print-ready files for a modular moss pole. The primary
user can use a tape measure and has never 3D printed
([ADR 3](docs/adr/0003-serve-growers-who-have-never-3d-printed.md)).

## Working here

- Tools come from mise. Run `mise install`, then `mise run setup`. `mise tasks` lists the tasks and
  `mise run <task> --help` their arguments. Do not install tools globally or add npm scripts.
- Not sure where to start, or whether a decision is Kyle's? Read `.agents/skills/ask-kyle/SKILL.md`.
- Work in RED, GREEN, refactor. Start from a scenario in `tests/e2e`, phrased as what the grower does and sees. Commit
  at every GREEN and again after a refactor.
- NEVER use conventional commits. Read `.agents/skills/commit-messages/SKILL.md` before the first commit.
- NEVER write a comment, doc comments included; `mise run lint:comments` enforces it. Read
  `.agents/skills/write-without-comments/SKILL.md` before writing code, and `.agents/skills/delete-comment/SKILL.md`
  before removing a comment that is already committed.
- ALWAYS use the newest version of every dependency and tool, looked up at its official release channel, never from
  memory. Read `.agents/skills/newest-versions/SKILL.md` before adding, updating or naming a version.
- Before you add or change a browser test, read `.agents/skills/browser-scenarios/SKILL.md`.
- Before you change the shape, size or limits of a part, read `.agents/skills/change-the-cad/SKILL.md`. To try a shape
  on the printer first, read `.agents/skills/test-print/SKILL.md`.
- Before you change anything a grower sees or hears, read `.agents/skills/visual-identity/SKILL.md`.
- Markdown is wrapped at 120 characters and its tables line up. `mise run fix` does both; keep table cells short.
- Python runs with `uv run`, and its packages are in `pyproject.toml`. Every function has types, and data from outside
  gets a `TypedDict` or a small class where it comes in. `mise run lint:types` checks it.
- Scripts are TypeScript; Node and mise run them as they are. No `any`, no `!`: data from outside is `unknown` until a
  function has checked it, and `sure()` in `site/typed.ts` says what is missing. `mise run lint:types` checks this too.
- Tasks are scripts in `mise/tasks/`. Declare metadata with `#MISE` and arguments with `#USAGE`; do not parse `$1`.

| When                          | Run                                       |
| ----------------------------- | ----------------------------------------- |
| Planner or adapter changed    | `mise run test:unit`                      |
| Rust changed                  | `mise run test:core`                      |
| One scenario                  | `mise run test:e2e --grep "saved design"` |
| A scenario is new or changed  | `mise run test:e2e --slow --grep "title"` |
| Safari or Firefox             | `mise run test:e2e --browser webkit`      |
| Geometry or export changed    | `mise run test:cad`                       |
| Pictures of the parts changed | `mise run cad:render`                     |
| Something in `cad/` changed   | `mise run assets sync`                    |
| Before handing work over      | `mise run check`                          |
| After the workflow deployed   | `mise run test:live`                      |

## Working with Kyle

- Keep a detailed task list in your harness for anything with more than two steps. When he interrupts, add his request
  to it, then return to what was open.
- Answer a question in words before the next tool call. "Status?" gets: done, doing now, still to do.
- Before a wait of more than a minute, say what you are waiting for and roughly how long it takes.
- Make what he asked for and stop there. A layout is not a sliced file; "brainstorm" means options, not code.
- Push finished work to `main`, wait until the workflow is green, then run `mise run test:live`. Only then is it done.
- End with at most one question: the one that blocks the next step.
- What he sees on his printer, phone or screen is a fact. Find the cause; do not ask him to prove it.
- A rule he gives in chat that should last goes into this file or a skill in the same session. What is only in the chat
  gets lost.

## Rules that protect the person printing

- `cad/rhizome.scad` is the only definition of the geometry. Never edit or scale an STL.
- Never hand out stock files for a changed design, or a partial kit after a failure.
- No backend, accounts, keys, telemetry or requests to other hosts.
- Links to a shop are only on `site/supplies.html`, never in the kit: Amazon forbids them offline
  ([ADR 69](docs/adr/0069-say-what-to-fill-the-pot-with-and-where-to-buy-it.md)). Advice about plants names its source.
- Do not weaken a connector, shorten a part to fit a printer, or relax a check to make a design pass. Explain the
  problem to the user instead.
- Heights are counted shoulder to shoulder; a printed part is 18 mm taller than the height it adds.
- Parts join with the connector in `cad/docs/twist-lock-3.md`. Changing its lugs, angles, fixed sizes or gap rules
  breaks compatibility with parts already printed. It needs a new connector and CAD version, new stock files
  (`mise run cad:export`), new fixtures and an ADR.
- The dimension rules exist in `core/src/lib.rs`, `site/model.ts` and the CAD file. Change all three together, with
  `tests/planner-fixtures.json` and `tests/dimension-limits.json`.
- Only test pieces of the lock have been tried in print, at 45 mm: they fit snugly, click and hold by hand. Do not write
  that a pole is strong, watertight or prints without supports.
- Keep the hardware licence and notice with the CAD files, and never copy another vendor's model.

## Decisions and background

Decisions live in `docs/adr`. Read the relevant ones before changing direction. When you make a new one, add a record of
at most 75 lines with `mise exec -- adr new <title>` and say whether the user asked for it. Known shortcuts are in
`docs/issues`.

Besides those, write a document only if it explains how to use or design something, states requirements for durable
work, or is a skill that makes later sessions productive. No status reports, histories, handovers or backlogs: git and
the tests hold those ([ADR 63](docs/adr/0063-keep-only-documents-that-guide-work.md)).

Read these when the task needs them, not up front:

- `docs/REQUIREMENTS.md`: what the pole must do, what nobody has checked, and the physical test plan.
- `cad/README.md`: CAD parameters and printing notes.
