# 35. Route work with an ask-kyle skill

Date: 2026-12-22

## Status

Accepted

## Context

The user asked for a local counterpart to `ask-matt` from Matt Pocock's [skills](https://github.com/mattpocock/skills).
That skill is a router: describe a situation, and it names the skill or sequence that fits. This repository now has
skills, tasks, records and issues that nobody should have to remember.

## Decision

`.agents/skills/ask-kyle` maps situations to routes through them, and lists what only Kyle decides. It recommends and
stops. The text is our own; the idea of one main route with ways onto it, and of choosing what to do with a session
between steps, comes from `ask-matt`.

The documentation of `ask-matt` names three faults: it answers from its own summaries, calls installed skills missing,
and falls behind when skills are added. Ours therefore lists the skills and tasks, and reads a skill, before it answers.

## Consequences

- A new skill is found even when the map does not mention it. A new route still has to be added by hand.
- It leaves out the skills we do not have, such as writing specs and tickets. Install or write those when the work needs
  them.
