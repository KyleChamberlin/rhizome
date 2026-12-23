# 52. Put the print layout and a guide in the kit

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked for printing instructions in the kit: how many of each piece and which way up. He also asked for a 3MF file
for OrcaSlicer with the right setup and number of plates for the chosen printer. He wants the layout, not a sliced file.

## Decision

Details are the agent's choice.

- Every kit has `Start here.html`. It works without a connection and shows each piece in the position it prints in,
  drawn from the file itself, with the number to print and a drawing of every plate.
- A printer from the list also gets `rhizome.3mf`, in the kit and as a download of its own. It holds the pieces, the
  plates, and walls, infill, brim and "no supports" per piece. It holds no G-code.
- The file only *names* the printer, process and PETG presets. OrcaSlicer takes the values from its own installation. We
  do not copy its profiles, and nobody prints with start code from our site.
- Kyle also asked for an `AGENTS.md` in the kit instead of the README of the repository. It tells an agent what to print
  and how to lay it out in any program, with the position of every copy, and to slice only when asked.
- `mise run orca:profiles <versions>` reads those names from official releases. A name is used only if it exists in all
  of the versions given, now 2.4.2 and 2.5.4.
- Test rings are alone on plate 1. Flat pieces come next, then at most four tall ones per plate, so that one failure
  does not cost everything.

## Consequences

- Opened in OrcaSlicer 2.4.2 for the Neptune 4 Plus: a project with three plates and Orca's own presets, no warnings.
  Other printers are checked by our tests only, and nothing was printed from such a file.
- Someone who has not added the printer in OrcaSlicer gets a generic one. The guide says to add it first.
- The Bambu Lab H2D and printers that are not in the list get the guide and the STL files.
- OrcaSlicer reads plates only from files that carry its version tag. We state 2.3.2 as the format and name Rhizome as
  the application. A change to its format can break this.
- The settings per piece come from `cad/README.md`. They are starting points, not tested ones.
