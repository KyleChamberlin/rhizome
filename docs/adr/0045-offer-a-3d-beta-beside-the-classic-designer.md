# 45. Offer a 3D beta beside the classic designer

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked for an app that looks and works "super crazy cool": a beta that is rendered in 3D and fun to use, next to the
existing interface, with a beta switch at the top and a banner that invites people to try it. The rest of this record is
the agent's choice.

The classic page is a form in millimetres. Its main reader has never printed anything
([ADR 3](0003-serve-growers-who-have-never-3d-printed.md)).

## Decision

- The beta is its own page, `site/beta.html`, with its code in `site/beta/`. The classic page gains only the switch and
  the banner. Both share the planner, the kit maker and the kit contents.
- Growers pull on handles in the scene or type centimetres. The planner is asked after every pull. A handle stops where
  the design would stop working and says why in plain words, so no rule is copied.
- The beta asks for the opening of the pot. When it is narrower than the floor, the foot is made 3 mm smaller than the
  opening. This uses fields the design file already had.
- While designing, the pole is a sketch drawn from the same measurements, and it says so. The print and the assembly
  show the real files ([ADR 7](0007-never-pass-off-stock-files-as-a-custom-design.md)).
- The choice of page is remembered. A design travels only at the moment of switching, so a reload still starts fresh.
- Without 3D the grower lands on the classic page with a note. Slow devices get fewer effects. Reduced motion is
  respected. Sound is off until someone turns it on.

## Consequences

- There are two interfaces to keep working. When the beta has proved itself, one of them should go.
- The sketch copies the look of the CAD model by hand. A change to the shape of a part needs a look at
  `site/beta/sketch.js`.
- The beta loads Three.js before it can show anything, and draws all the time, unlike the classic view
  ([ADR 26](0026-draw-the-3d-view-only-when-it-changes.md)). It uses more battery.
- The browser specs take longer, because the test machines draw 3D without a graphics card.
