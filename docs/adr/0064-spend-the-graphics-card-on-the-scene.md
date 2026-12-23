# 64. Spend the graphics card on the scene

Date: 2026-12-23

## Status

Accepted. Amends [ADR 45](0045-offer-a-3d-beta-beside-the-classic-designer.md).

## Context

Kyle asked for a faster and steadier beta. On his M3 Pro the picture sometimes turned coarse. On his Pixel 10 Pro XL the
leaves went missing. He suggested moving work to Rust if that made sense. How to solve it is our choice.

- The coarse picture was ours. One stall of a second lowered the quality for good, and the change itself caused the next
  stall. We could repeat it at will.
- Post-processing took 10 of 13 ms per frame at 3024 by 1720. It smoothed edges again in every full-screen pass.
- The phone has a graphics driver that crashes on scenes like ours
  ([report](https://issues.chromium.org/issues/549870879)). After such a crash the browser empties every 2D canvas. We
  drew our leaves from them, so they came back transparent.

## Decision

- `film.ts` smooths edges once, in the scene, and adds glow and colours in one last pass. Colours take 11 bits instead
  of 16 where the card can do that.
- `pace.ts` lowers the resolution only when most frames are slow **and** the card is still busy when the next one
  starts. It goes in small steps, comes back by itself, and waits longer after a failed attempt. Leaves and scenery
  always stay.
- Every canvas draws itself again when the browser gives it back, and the room light is made again.
- After a crash, shadow maps stay off for a day on that card, and a soft shadow under the pot replaces them. The driver
  known to crash starts that way.
- Shaders are prepared in the background, also those for the printer with its lamp.

Not done:

- **Rust.** A plan takes 0.01 ms, moving the plant 0.01 ms per frame and a new pole 1.7 ms. The processor is idle for
  more than 90% of the time.
- **WebGPU.** The card is no longer the limit, every shader of our own would have to be rewritten, and it is reported to
  be [broken on the same phone](https://github.com/playcanvas/engine/issues/8874).

## Consequences

- A frame takes 3.7 ms instead of 13 on the M3 Pro, and 1.5 instead of 4.6 at the size of a phone, with every effect on.
- `film.ts` uses the inside of the bloom pass of Three.js. An update can break that; the compiler and the pictures show
  it.
- We have not seen the fix on a Pixel. We crashed the graphics process of Chrome on a Mac instead, which gave the same
  picture without leaves.
