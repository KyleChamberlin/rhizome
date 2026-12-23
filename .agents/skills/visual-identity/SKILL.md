---
name: visual-identity
description: Understand how Rhizome looks, moves and talks before changing what a grower sees. Use when you add or change a screen, control, colour, font, icon, animation, sound, message or 3D object in the app, or review such a change.
---

# Follow the visual identity

A new element should look as if it had always been there. Understand first, then design, then build.

## 1. Understand

Read these completely, in this order:

1. `docs/IDENTITY.md`: the idea, the job of every token, the words, and the pieces we have.
2. `site/beta/identity.css`: the values.
3. The element most like yours: its HTML in `site/beta.html`, its rules in `site/beta/beta.css`, and what fills it. The
   views are in `site/beta/main.ts` (`PAINT`), the wording of limits and notes in `site/beta/words.ts`.

Then look at the app itself: `mise run dev`, and open `beta.html`. Go through the guide, every line in Design, Print and
Build.

## 2. Design

Answer these before you write code. If you hand the work over or ask Kyle, include the answers.

1. **Need:** what does the grower want at this moment, in their words?
2. **Scene:** can the pot, pole or plant show it, so the card does not have to?
3. **Piece:** which existing piece does this? If none, why not?
4. **Colour:** which job is it: the next step, chosen, measured, to mind, or in trouble? If none, use ink on paper, or
   moss when it only supports something else.
5. **Rank:** does the view still have only one clay button?
6. **Words:** what does it say, and what does it say at a limit and after a failure?
7. **Truth:** when is this known, where does it come from, and how exact is it? Say "about" when it is an estimate, and
   say nothing before it is known.

Stop and ask Kyle when the answer needs a new colour, a new font, a surface beside the card, a new step or a new kind of
piece, or goes against a principle. Another object in the scene is fine if it is part of the story. Bring what you want,
what the identity offers instead, and which one you would take.

## 3. Build

Start with a scenario in `tests/e2e/beta.spec.ts`, as `AGENTS.md` asks.

- Take every colour, size, corner, shadow and speed from a token. In CSS that is `var(--leaf)`. In the scene it is
  `color('leaf')` from `site/beta/identity.ts`.
- Real materials, such as plastic, clay and leaves, keep their colours in their own file. Do not use them for controls.
- A new or changed token goes into `identity.css` and `docs/IDENTITY.md` together. Text on a new surface goes into the
  contrast test.
- The classic page (`site/index.html`) has its own look. Do not mix the two.

## 4. Check

`mise run test:unit` finds loose colours, type, corners, shadows and speeds in the stylesheet, unused tokens, weak
contrast in the listed pairs, and a guide that is out of date. It does not check spacing, or colours made up in the
scene, and it cannot see. So look at the change yourself:

- on a desktop (1280 px) and on a phone (390 px),
- in morning, golden and night light,
- with the keyboard only, and with reduced motion,
- with the longest text and the largest number it can hold.

Put a picture from before next to one from after. If the new element is the first thing you see and it is not the next
step, make it quieter.
