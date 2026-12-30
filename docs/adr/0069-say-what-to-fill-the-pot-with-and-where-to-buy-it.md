# 69. Say what to fill the pot with, and where to buy it

Date: 2026-12-30

## Status

Accepted. Amends [ADR 54](0054-show-how-to-build-the-pole-as-a-fifth-step.md).

## Context

The instructions said "soil" for every plant and put moss in the buried tube. Kyle, who grows these plants, asked for
clay pebbles (LECA) in that tube, with moss as an equal choice, for heavy stones on the foot to steady the pole, and for
a chunky mix that suits each plant. He also asked for Amazon affiliate links to everything we recommend.

## Decision

Kyle asked for all of that. The numbers, the mixes and where the links go are our choice.

- Each plant in `site/beta/species.ts` names a mix from `site/growing.ts`, and each mix names its source. Universities
  and the Royal Horticultural Society come first, growers where those say nothing. A pole for no particular plant gets
  equal parts of bark, perlite and coir.
- Clay pebbles are the first choice where 16 mm of room is left beside the stick, because the usual bag holds 8 to 16
  mm. In a narrower tube the instructions ask for moss. Without a stick, a little moss at the bottom keeps the pebbles
  from falling through the foot.
- Stones of 2 to 4 cm go on the foot before the pot is filled, one layer. The step is left out where the pot has less
  than 4 cm of room beside the pole.
- `site/supplies.html` lists everything with amounts for this pot. The design travels in the address, so nothing is
  stored.
- The links are searches, not products: a search does not go out of stock, and we have tried no product.
- **Shop links are only on that page.** Amazon forbids them in anything offline, and the kit is a download. The guide in
  the kit has the same list without links.
- The partner tag is `AMAZON_TAG` in `site/supplies.ts`. Once it is filled in, the page shows the sentence that Amazon
  requires.

Not chosen: cotton balls. They belong to a tank that drips through cotton, which Kyle is still testing. Today's tank
uses a cord ([ADR 53](0053-water-the-moss-with-a-wick-over-a-chimney.md)).

## Consequences

- A new plant needs a mix with a source.
- The page loads nothing from Amazon. Only a click goes there, so [ADR 5](0005-run-everything-in-the-browser.md) still
  holds.
- Nobody has measured how much the stones help, or how water moves through the pebbles.
- The links lead to the American shop. Growers elsewhere have to search in their own.
