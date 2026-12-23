---
name: ask-kyle
description: Find the skill, task or sequence of steps that fits a situation in this repository. Use when someone asks where to start, which skill or task to use, what comes next, or whether a decision is Kyle's.
---

# Ask Kyle

You do not have to remember every skill and task. Describe the situation and get a route.

**Recommend and stop.** Answer with the steps in order, what to run or read at each one, and where Kyle has to decide.
Do not start the work.

Before you answer:

1. List `.agents/skills` and run `mise tasks`. Those are complete; this page is a map and can be behind.
2. Read the `SKILL.md` of every skill you are about to recommend, or to recommend skipping. Where it differs from this
   page, it is right.
3. If the situation could go two ways, ask one question. If two routes look alike, say which one and why not the other.

## The main route: from idea to commit

1. **Know what was decided and what is known.** The records in `docs/adr` that touch the idea, `docs/issues`, and the
   gaps and backlog in `docs/HANDOFF.md`.
2. **Settle the open questions** with Kyle, one round, facts looked up first. Record each decision that lasts:
   `mise exec -- adr new <title>`.
3. **RED.** See a test fail for the right reason. If a grower can notice the change, that is a scenario in `tests/e2e`,
   in the words of someone who has never 3D printed: `mise run test:e2e --grep "<title>"`. A rule underneath gets a unit
   test, too or instead.
4. **GREEN.** `write-without-comments` while coding. A dimension rule changes in Rust, JavaScript, the CAD file and
   `tests/planner-fixtures.json` and `tests/dimension-limits.json` together. `mise run dev` shows the page.
5. **Commit** at every GREEN, and again after a refactor: `commit-messages`.
6. **Hand over** after `mise run check`.

Text that no test covers, such as documents and skills, goes from step 2 to step 5.

## Ways onto the main route

Take the first row that fits.

| Situation                                        | Do first                                                                                                                                                          | Join at |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| A print binds, wobbles or leaks                  | Change no code. Try the gap settings in the app and print the two fit coupons (`cad/README.md`). Bring Kyle the result: it is the first physical evidence (ADR 4) | 2       |
| A new default for a gap or size                  | Kyle decides: the app then refuses designs saved with the old version. Read "Changing the CAD file" below                                                         | 2       |
| Lugs, lock angles, connector sizes or gap limits | Kyle decides: parts already printed stop fitting (ADR 43). Read "Changing the CAD file" below                                                                     | 2       |
| Any other change to a shape in `cad/`            | Read "Changing the CAD file" below                                                                                                                                | 3       |
| Something is broken, or is in `docs/issues`      | Look there first: it may be known. Make it fail on demand. The commit that fixes a known one deletes its file                                                     | 3       |
| Tidying code, same behaviour                     | Start with the tests green, change no test, and commit it apart from other changes                                                                                | 4       |
| Adding or updating a dependency                  | `newest-versions`; `mise run update` for everything at once                                                                                                       | 5       |
| Something a grower sees or hears                 | `visual-identity`: answer its questions before writing code                                                                                                       | 2       |
| `lint:comments` stops your change                | `write-without-comments`: say it elsewhere and remove the comment                                                                                                 | 5       |
| A comment that was already committed             | `delete-comment`, in a commit of its own                                                                                                                          | 5       |
| A new rule for agents                            | A skill, one line in `AGENTS.md`, and a task and hook if a tool can check it                                                                                      | 5       |

**Changing the CAD file.** Edit `cad/rhizome.scad`, never an STL. Run `lint:scad`, `assets sync` and `test:cad`. If the
standard design comes out different, it also needs a new CAD version, new stock files (`mise run cad:export`), new
pictures (`mise run cad:render`), new fixtures and a record.

## What only Kyle decides

- Anything that makes printed parts incompatible, or weakens a connector or a check.
- A new colour, font, panel or step in the app, or a change to a principle in `docs/IDENTITY.md`.
- What a grower is asked for, and what the app does when a pot does not fit (ADR 3).
- Using an older version because the newest does not work.
- Dropping the JavaScript planner (ADR 9).
- Publishing, pushing, or rewriting commits that exist.

Look facts up yourself. Bring him the choice, what each option costs, and which one you would take.

## Between two steps

Decide what to do with the session when a step is finished, not in the middle of one. Take the first that fits:

1. **Carry on**, when the next step needs the reasoning you just went through.
2. **Start fresh**, when nothing here matters to what comes next.
3. **Write a handover**, when the work moves to another tool, directory or person.
4. **Delegate**, when the next step can be described completely and needs no steering.
5. **Summarise and continue**, when none of these fits.
