# 4. The size tolerance is wide and written twice

## Where

`accept` in `site/app.js` and `EXTENT_TOLERANCE_MM` in `tests/native_cad.py`, both 0.6 mm.

## What is wrong

Nothing keeps the two equal, and nothing says why 0.6. The default thread gap is 0.35 mm, so a part can be wrong by more than
the whole gap and still be accepted. In `mise run test:cad` all eight parts match the plan to two decimals.

## What we want

One tolerance, as small as the shapes allow, used by the app and the test.
