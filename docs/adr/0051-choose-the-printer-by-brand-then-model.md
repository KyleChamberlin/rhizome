# 51. Choose the printer by brand, then model

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked for the Elegoo Neptune 4 Pro, Plus and Max, because that is what the family has, and for a brand before the
model, so that nobody has to search one long list. The beta offered five printers from four brands. It showed one of
them as chosen before anyone had chosen, and forgot the choice after every visit.

## Decision

- The Print step asks for the brand, then shows only its models. "Another brand" and "Another model" ask for the size.
- `site/beta/printers.js` holds the list. A size is only added when the maker states it. If a printer prints less with
  two nozzles than with one, the list has the smaller number for each direction.

The rest is the agent's choice.

- Nothing is chosen for the grower. Until they choose, the pieces are sized for 22 × 22 × 25 cm, and the page says so.
- The printer is remembered in the browser and used from the first step. A 35 cm pot is no longer refused when the
  printer can make its foot.
- A design that was made for another size keeps it.

## Consequences

- The list needs care: a new printer is missing until someone adds it. "Another model" covers the gap.
- Sizes were read on 22 December 2026 on elegoo.com, bambulab.com, creality.com, prusa3d.com and anycubic.com. The
  Neptune 3 Max is left out, because its page is gone.
- Slicers keep a margin at the edge of some printers. The planner warns when a part nearly fills the plate.
- On the first visit a wide pot is still limited until the printer is chosen in the last step.
