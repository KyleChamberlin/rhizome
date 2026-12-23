# 57. Guide once, then put every setting in one place

Date: 2026-12-23

## Status

Accepted. Replaces the walk through five steps from [ADR 45](0045-offer-a-3d-beta-beside-the-classic-designer.md) and
[ADR 54](0054-show-how-to-build-the-pole-as-a-fifth-step.md).

## Context

The beta had grown to five steps with many options. Changing an earlier decision meant walking back and forth. Kyle
wants to keep the guided feel, but get people through it quickly and then let them tinker with everything. He also wants
to put away the plant, the pot and the soil, to see what is being designed.

## Decision

Kyle chose the questions of the guide, the lines and what a returning grower sees. The rest is the agent's choice.

- **Guide:** four questions, one per screen: plant, pot, height, printer. "Skip to all settings" is on each of them.
- **Design:** one line per topic with its current value: plant, pot, pole, stick, 3D printer. One is open at a time. The
  camera and the handles go with it. The guide shows the same controls, only fewer, so nothing exists twice.
- **Three places instead of five steps:** Design, Print and Build. "Print my pole" starts at once from Design.
- **Show:** plant, pot and soil can each be put away. Choosing a plant or a pot colour brings that thing back. The stick
  is inside the pole, so its line makes the pole see-through.
- **Coming back:** the last design is kept in the browser about once a second and opens in Design. That includes adding
  to a printed pole, so that nobody prints a whole pole again by mistake. "Start over", pressed twice, leads back to the
  guide and forgets that design. Saved poles stay.

## Consequences

- Someone who comes from the classic page with their own measurements lands in Design with the pot open. With the
  untouched standard design they get the guide.
- The browser keeps one last design. Two open tabs overwrite each other's.
- The guide does not ask about the stick, the position in the pot or the thickness of the pole. Those start with the
  standard values.
