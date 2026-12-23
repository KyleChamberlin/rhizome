# What has been checked

Rerun everything with `mise run check`. Last run on 2026-12-22, on macOS with Apple silicon. The tests also run on Linux
before every release.

| Check                           | Command                                   | Covers                                                                                                                                                                                                                                             |
| ------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rust planner                    | `mise run test:core`                      | Expected plans in `tests/planner-fixtures.json`                                                                                                                                                                                                    |
| JavaScript planner and adapters | `mise run test:unit`                      | The same plans, stock STL sizes, closed surfaces, design files, engine arguments and errors                                                                                                                                                        |
| Built app in Chromium           | `mise run test:e2e`                       | Custom, 30 mm, 40 mm, 50 mm and 80 mm kits from the real CAD engine; ZIP, 3D view, cancelling, failures, save and reopen                                                                                                                           |
| 3D beta                         | `mise run test:e2e beta`                  | Switching with the design, dragging, typing and keys, limits, kits, a narrow opening, plants, saved poles and add-on kits, failure and retry, no 3D, a phone with less motion                                                                      |
| App opened without a build      | `mise run test:e2e source-preview`        | Stock kit only; custom designs refused                                                                                                                                                                                                             |
| Dimension limits                | `mise run test:unit`                      | Rust, JavaScript and the CAD file accept and refuse the same sizes at each limit                                                                                                                                                                   |
| CAD source                      | `mise run lint:scad`                      | Syntax, unknown or unused names, wrong arguments; nothing is rendered                                                                                                                                                                              |
| Leaf-shaped openings            | `mise run test:cad`                       | Every shape on four poles: no ceiling flatter than 45 degrees, enough wall and open area, no folds, same as the live sketch                                                                                                                        |
| Browser meshes against OpenSCAD | `mise run test:cad`                       | A custom 65 mm kit, a 40 mm kit with a rod, the test kit and three sections with plant leaves: closed, one body, same bounds within 0.01 mm, same volume within 0.1%                                                                               |
| Stock meshes                    | `mise run cad:export`                     | Closed, one body, no degenerate triangles, for the eight standard parts                                                                                                                                                                            |
| Twist lock and stack            | `mise run test:cad`                       | The way in, the turn, the stop, wrong angles, neighbours and rod; the tank is closed below the water and the wick has a free path; the full sweep is in the [report](../cad/docs/twist-lock-1-validation.md)                                       |
| Drainage                        | `mise run test:cad`                       | Twelve assembled poles, three of them in the middle of the pot, on a 0.5 mm grid, gaps under 3 mm counted as blocked: all but 0.1 ml flows down and out through the foot, and separately into the soil; every hole under the foot reaches its edge |
| How to build the pole           | `mise run test:unit`, `mise run test:e2e` | Order of the steps, length of stick and wick, a scene for every step, additions only show what changes. The scenes were looked at by hand, on a desktop and at phone width                                                                         |
| Guide and settings              | `mise run test:unit`, `mise run test:e2e` | Guide to a finished kit, back and skip, every setting from Design, things put away, last design and an addition after a reload, starting over. The look was checked by hand, on a desktop and at phone width                                       |
| Small screens                   | `mise run test:e2e`                       | Labels, handles, card and badge never overlap, for a short, a normal and the tallest pole, on five screens from 320 by 568 to 1024 by 600                                                                                                          |
| Winter dress                    | `mise run test:unit`, `mise run test:e2e` | Snow and hat on the first and last day, no trace of them the day before and after. The look was checked by hand                                                                                                                                    |
| Print layout                    | `mise run test:unit`                      | Four poles on every listed printer: all copies placed, apart and inside the plate, rings first, no supports, no G-code. Opened by hand in OrcaSlicer 2.4.2 for one printer                                                                         |

## Not checked

- **The speed of the beta on real phones and older computers.** It was only watched on Apple silicon.
- **Printing.** 45 parts were sliced without supports once, by hand. No part has been printed.
- **Fit, strength and water.** No coupon measured, no load applied, no reservoir filled, no plant grown. The plan is in
  section 6 of [the design history](DESIGN_HISTORY.md).
- **Whether the anchor passes through the pot mouth.** The beta asks for the opening and makes the foot 3 mm smaller; no
  real pot has been tried. The classic page only knows the floor diameter.
- **Real phones, and Safari itself.** The specs run in Chromium. On 2026-12-23 all of them also passed by hand in
  Firefox and in WebKit, the engine of Safari, on a Mac.
- **Memory use** and generation time on slow devices.
