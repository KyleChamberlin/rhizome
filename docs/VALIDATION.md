# What has been checked

Rerun everything with `mise run check`. Last run on 2026-12-22, on macOS with Apple silicon. The tests also run on Linux
before every release.

| Check                              | Command                            | Covers                                                                                                            |
| ---------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Rust planner                       | `mise run test:core`               | Expected plans in `tests/planner-fixtures.json`                                                                   |
| JavaScript planner and adapters    | `mise run test:unit`               | The same plans, stock STL sizes, closed surfaces, design files, engine arguments and errors                       |
| Built app in Chromium              | `mise run test:e2e`                | Custom, 30 mm, 50 mm and 80 mm kits from the real CAD engine; ZIP, 3D view, cancelling, failures, save and reopen |
| App opened without a build         | `mise run test:e2e source-preview` | Stock kit only; custom designs refused                                                                            |
| Dimension limits                   | `mise run test:unit`               | Rust, JavaScript and the CAD file accept and refuse the same sizes at each limit                                  |
| CAD source                         | `mise run lint:scad`               | Syntax, unknown or unused names, wrong arguments; nothing is rendered                                             |
| Browser meshes against OpenSCAD    | `mise run test:cad`                | A custom kit and the smallest test kit: closed, one body, same bounds within 0.01 mm, same volume within 0.1%     |
| Stock meshes, 50 and 80 mm subsets | `cad/tools/validate.py`            | Recorded in `cad/docs/mesh-validation.txt` and `cad/docs/variant-validation.txt` with the original CAD            |
| Thread clearance                   | none                               | Five digital positions, recorded in `cad/docs/mesh-validation.txt`                                                |

## Not checked

- **Printing.** No part has been sliced or printed. Support-free printing is a design intent.
- **Fit, strength and water.** No coupon measured, no load applied, no reservoir filled, no plant grown. The plan is in
  section 6 of [the design history](DESIGN_HISTORY.md).
- **Whether the anchor passes through the pot mouth.** The app only knows the floor diameter.
- **Firefox, Safari and real phones.** The specs run in Chromium, one of them at phone width.
- **Memory use** and generation time on slow devices.
