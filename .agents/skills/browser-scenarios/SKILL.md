---
name: browser-scenarios
description: Write browser scenarios that pass on every computer, not only on the fast one they were written on. Use before adding or changing a test in tests/e2e, and when one fails on GitHub, in Safari or Firefox, or only sometimes.
---

# Write scenarios that hold on a slower computer

GitHub has no graphics card, two workers and other fonts. All releases that failed there had passed on Kyle's Mac.

## Write

- The title says what the grower does and sees. Selectors go into `tests/e2e/designer.ts` or `betaOf` in `beta.spec.ts`.
- **Wait for a state, not for time.** Use `expect(...).toBeVisible()` or `expect.poll(...)`. A fixed wait is right only
  when the scenario is about time passing.
- **Let the picture settle first.** The camera glides and the plant sways. Before you measure a handle, use
  `beta.holdsStill`. Before you compare pictures, take two that agree.
- **Click one thing.** Use a role and a name, or a text inside its container. The same word can turn up twice, such as
  the Latin name on the plant card.
- **Expect other fonts.** Text is wider or narrower on Linux and on phones. Check that it can be read, not how wide it
  is.
- **Fix what varies.** The date is a summer day in the beta tests; set another only for the season.

## Run

1. RED: `mise run test:e2e --grep "title"`. It fails for the reason you expect.
2. GREEN, and then `mise run test:e2e --slow --repeat 3 --grep "title"`.
3. If it touches the 3D view, touch or files: also with `--browser webkit` and `--browser firefox`.

## When it fails somewhere else

1. Read the failure: `gh run view <run> --log-failed`.
2. Repeat it here with `--slow`, and look at the picture. Is the app wrong on a slower computer, or is the test in a
   hurry? Labels that did not fit on GitHub did not fit on phones either.
3. Fix that. Do not widen a limit or add a wait to make it pass.
