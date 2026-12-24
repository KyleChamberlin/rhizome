# 67. Explain the fit on a page of its own

Date: 2026-12-24

## Status

Accepted.

## Context

Every printer lays down its plastic a little thicker or thinner, so the lock can come out too tight or too loose. Two
settings make up for that ([ADR 66](0066-tighten-the-lock-and-hold-it-with-three-springs.md)), but nothing told a grower
which one to change. Kyle asked for a help page that both designers link to.

## Decision

Kyle asked for the page. How it works is our choice.

- `site/fit.html` starts from what the grower notices with the test rings. Each case leads to one change of 0.05 mm and
  says which ring to print again. The lock tightness only changes the outside ring; the radial gap changes both.
- Before any number, it says what to look for on the rings: strings, slits that stuck together, a bulge at the bottom.
- It wears the identity of the beta and opens in a tab of its own, so that a design or a finished kit is not lost.
- The settings stay on the classic page. The help sends growers from the beta there with the Beta switch, which takes
  the design along both ways.

## Consequences

- A test compares the limits and the starting values on the page with those in the designer. The advice itself comes
  from the shape of the lock and has not been tried on several printers. Reports from growers should change it.
- Growers in the beta have to visit the classic page for these two numbers. If many of them do, the beta should get
  controls of its own.
- The numbers belong to a printer but are kept with a design, so the grower has to write them down.
