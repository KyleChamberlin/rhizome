# 50. Give the app one visual identity

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked for an app palette, a visual identity with fonts and a design language based on the beta, and a skill that
makes agents understand it before they add to the interface. The beta had a clear look, but it lived in one stylesheet:
eight named colours, some thirty loose ones, and about twenty font sizes.

## Decision

- `site/beta/identity.css` holds the values. The stylesheet and the 3D scene both read them from there.
- `docs/IDENTITY.md` explains them: the idea, the job of each colour, type, motion, words and existing pieces.
- `.agents/skills/visual-identity` says how to use both, and what to ask Kyle.
- `tests/identity.test.mjs` refuses loose values, unused tokens, weak contrast, and a guide that differs from the
  values.

The agent chose the names and changed what broke its own rules. Clay is darker, because text on it had a contrast of 3.9
to 1. Step numbers and field borders are easier to see. The smallest text is 12 px instead of 10. Twenty font sizes
became six. Headlines use the real italic of Fraunces instead of one slanted by the browser, which adds 150 kB.

Colours of real materials stay with their objects, because they imitate things and carry no meaning.

## Consequences

- A new element is mostly a choice between existing pieces and tokens.
- The test cannot judge taste. The skill asks for a look at the result.
- The classic page keeps its own look. Restyling it is wasted work if it goes
  ([ADR 45](0045-offer-a-3d-beta-beside-the-classic-designer.md)), and which page stays is still open.
