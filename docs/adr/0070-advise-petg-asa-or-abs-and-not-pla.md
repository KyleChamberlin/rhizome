# 70. Advise PETG, ASA or ABS, and not PLA

Date: 2026-12-30

## Status

Accepted.

## Context

The instructions recommended PETG and said nothing about PLA, which is what most people have in their printer. Kyle
asked us to advise against PLA and to name PETG, ASA and ABS.

## Decision

- We say it wherever someone chooses a plastic: the Print step, the classic page, the guide and the brief in the kit,
  the shopping list and the CAD notes. The wording is in `site/plastic.ts`. The two pages repeat it.
- The reasons are that PLA is brittle and goes soft from about 60 °C, both from
  [Prusa](https://help.prusa3d.com/article/pla_2062). We do not say that it gives way sooner under a steady load,
  because published tests disagree on that between PLA and PETG.
- PETG comes first. [ASA](https://help.prusa3d.com/article/asa_1809) and
  [ABS](https://help.prusa3d.com/article/abs_2058) warp and give off harmful fumes, so we say that they need a closed
  printer and a well-aired room.
- Test rings are printed in the same plastic as the rest. The CAD notes used to allow PLA for them.
- It is advice. Nothing is blocked, and the layout for OrcaSlicer stays set to PETG.

## Consequences

- The lock has only been tried in PETG. ASA and ABS shrink more, so the fit may need another setting. The test rings
  show that.
