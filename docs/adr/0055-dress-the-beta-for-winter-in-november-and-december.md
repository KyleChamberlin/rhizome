# 55. Dress the beta for winter in November and December

Date: 2026-12-23

## Status

Accepted

## Context

Kyle asked for a temporary Christmas theme from 1 November to 31 December: a crooked Santa hat on the dialog "or
something", and a snowfall mode next to morning, sunset and night, with heavy snow on the ground and snow in the air.

## Decision

Kyle chose the dates, the hat and the snow. The rest is the agent's choice.

- The date on the grower's device decides. `site/beta/season.js` holds the rule, so it comes back every year.
- "Snow" is a fourth light. In season the page opens with it, and one press on the button leads to the other three. Out
  of season it is not offered.
- The hat sits on the corner of the card in every light. It covers no text, takes no clicks and is hidden from screen
  readers.
- Only the scene and the hat change. Words, buttons, colours of the card, measurements and files stay the same.
- What stands on the table stands on the snow, so no printed piece disappears in it.

## Consequences

- With reduced motion the flakes hang still.
- The snow is drawn all year in the code, but only shown in its own light.
- The classic page has no lights and stays as it is.
- To end the theme for good, remove `season.js`, `snow.js`, `#hat` and the light `snow` in `stage.js`.
