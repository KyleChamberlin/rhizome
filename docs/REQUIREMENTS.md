# Requirements for the hardware

What the pole must do, what nobody has checked, and how to find out. Only test pieces of the lock have been tried in
print.

## What it must do

- Stand in a pot people already own, on a flat foot that is not in the middle. The joint between foot and tube is where
  it will fail first, so it needs the strongest load path.
- End the closed tube at the soil line. Soil depth includes the foot.
- Grow by adding sections. All parts of one pole share a diameter and a lock.
- Look organic, and let air roots in.
- Print without supports.
- Take an optional plain stick, as thick as the grower measured, from the foot to the tank.
- Lead water from each piece into the next, and out into soil and pot.

## What has not been checked

- **Printing.** Parts were sliced with supports off, for one printer. Whether they come out well is unknown.
- **Fit and strength.** Kyle printed test pieces of the lock at 45 mm on 23 December 2026. One bump did not hold. Three
  springs, 1.8 mm thick, clicked but felt flimsy; 3 mm thick they were good, with a touch of play left. The lock since
  CAD 0.8.0 has those springs, and lugs that tighten at the end. By 30 December he had printed that too: it fits snugly,
  holds together and needs no mechanical change. It lacked a click, so he tried two steeper bumps. Three with a back of
  45 degrees worked great and are in CAD 0.9.0. One of 60 degrees was too tight and did not seat. No other diameter is
  known to have been printed. The narrow end is cut by six slits now; what that costs in strength is unknown. No load
  has been applied, so there is no safe height or load.
- **Water.** No tank has been filled. That joints stay dry on the outside is a calculation, and how fast a wick waters
  the moss is unknown. In the standard tank it has to lift water 90 mm.
- **Wild roots.** No section with this pattern has been printed. How much its branches carry is unknown.
- **Plants.** Roots, moss and algae have not met this design. How much stones on the foot steady the pole, and how water
  moves through clay pebbles in the buried tube, has not been measured.
- **Pots.** No foot has been put into a real pot. Only the beta asks for the width of the opening.
- **Devices.** No real phone, no slow computer, and Safari only through its engine, WebKit.

## Test plan

1. **Rings.** Print both in the final material and position. Measure fit, how stiff the end of the turn is, play after
   the click, opening and elephant foot. Change only the gap settings, and write them down. Repeat when wet.
2. **Slices.** Go through every layer of the standard and the extreme sizes with supports off. Look for islands, long
   bridges and thin walls. Then print foot, tube, one section and tank.
3. **Pot.** Put them in a real pot. Measure floor, opening, soil depth, total height and play. Try adding a section.
4. **Load.** On a bench that can catch it, raise the load step by step, wet, with and without a stick: bending,
   twisting, tipping. Know how it fails before naming a safe height.
5. **Water.** Fill the tank over a tray and look for leaks. Then hang one wick and measure the flow over time, the
   spread through the moss, the joints, and what collects in the pot. Note cord, water, temperature and how tight the
   moss is.
6. **Plant.** Follow it for several months: roots, moisture, adding sections, wear, looks.

A result that changes a decision goes into an ADR; the line it settles is deleted here.
