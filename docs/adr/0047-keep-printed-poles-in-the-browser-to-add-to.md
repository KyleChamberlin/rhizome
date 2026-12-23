# 47. Keep printed poles in the browser to add to

Date: 2026-12-22

## Status

Accepted

## Context

Kyle asked for a way to save a design in the browser, so people can come back and print a larger water tank or more
sections. Parts only fit when pole thickness and lock match ([ADR 43](0043-join-parts-with-a-keyed-twist-lock.md)). The
height handle splits the whole pole into equal sections, so making a saved pole taller would have changed the length of
sections that are already printed.

## Decision

The way it works is the agent's choice.

- Poles are kept by name in `localStorage`, as the same design file people can download, plus plant and colours.
- A saved pole can be opened as a new design, or added to. Adding means it has been printed: only the height and the
  water tank can change, and height grows by whole sections of the printed length.
- An add-on kit holds only the new pieces, and is named `rhizome-add-on.zip`. It has no test rings.
- After printing, one button updates the saved pole.
- A pole from another version of the parts stays in the list, but cannot be opened or added to.

## Consequences

- There is still no account and nothing leaves the device. Clearing the browser data removes the poles, so the page
  offers a file as well.
- A new CAD version closes every saved pole to additions, even when the lock did not change. The next version that keeps
  the lock should read older designs.
- New sections cannot have another length, pattern or closed back than the old ones. They would fit, but a design has
  room for one kind of section.
- A taller pole also needs a longer stick. The page says so; it does not work out the length.
