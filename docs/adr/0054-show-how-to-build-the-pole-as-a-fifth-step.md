# 54. Show how to build the pole as a fifth step

Date: 2026-12-22

## Status

Accepted. [ADR 69](0069-say-what-to-fill-the-pot-with-and-where-to-buy-it.md) changes what goes into the tube and the
pot.

## Context

Kyle asked for a how-to that animates the assembly, filling the pot and putting in the wicks. Until now the app ended
with one short animation, "Click it together", which needed freshly made files and showed no moss, soil or wick. The
printing takes a day or more, so the grower comes back later with the pieces in hand.

## Decision

Kyle chose a fifth step, "Build", and that the plant goes in together with the soil. The rest is the agent's choice.

- "Build" works at any time, without files. If there are files, it shows their exact shapes.
- One small scene per step, from the test rings to the first weeks, with Back, Next, "Play it again" and a list of all
  steps. More sections are one step: "Do the same 2 more times".
- Someone who adds to a printed pole sees only what changes, starting with taking off the tank.
- The words are in `site/how-to.js`. `Start here.html` in the kit uses the same ones.
- `site/beta/acts.js` says how far along everything is at the end of each step, and `builder.js` draws any such state.
  So going back or jumping always shows the right picture.
- The tank is cut open on the bench, like the pot, because the way of the wick is the part nobody knows.
- After printing, the button that leads here is a quiet one. The clay button there is the print or the download.

## Consequences

- "Click it together" is gone; this replaces it.
- **Nobody has built a pole yet.** The order follows from the parts. Moss in the buried tube is our own idea, so that
  the moss above does not sink into it. Whether an old stick can be swapped in a rooted pole is unknown, and the step
  says so.
- The step with the glass is there because the rate of the wick is not measured
  ([ADR 53](0053-water-the-moss-with-a-wick-over-a-chimney.md)).
