# 32. Teach the rules in skills for any harness

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for rules that any coding agent can follow, whatever program runs it. Long instructions in `AGENTS.md`
cost every session, also the ones that do not need them.

## Decision

How to follow a rule is written once, in `.agents/skills/<name>/SKILL.md`: brief, with a name and a description that
says when to read it. `AGENTS.md` states the rule in one line and names the skill. Skills mention commands of this
repository, not features of one harness.

## Consequences

- A harness that does not find skills by itself still gets there through `AGENTS.md`.
- A rule that a tool can check gets a mise task and a hook as well. The skill explains; the hook enforces.
