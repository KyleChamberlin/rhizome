# Validation evidence and limitations

**Snapshot: 2026-12-20.** This file is explicit about evidence; tests written but not executed successfully are not passes.

| Check                                                                                  | Result                        | Evidence / interpretation                                                                                                                                                           |
| -------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Original CAD default, eight parts                                                      | PASS (native digital)         | `../cad/docs/mesh-validation.txt`: manifold/watertight meshes, consistent winding, positive volume, single component, no tiny triangles                                             |
| Original 50/80 mm variants                                                             | PASS (native digital, subset) | `../cad/docs/variant-validation.txt`: anchor, base, section, reservoir for two variants                                                                                             |
| Default nominal connector screw path                                                   | PASS (five digital samples)   | `../cad/docs/mesh-validation.txt`: no positive-volume collision at sampled axial positions, not fit/strength certification                                                          |
| New changed web configuration through actual shared `-D` mapping and native OpenSCAD   | PASS (all eight parts)        | `native-cad-validation.txt` from `python3 tests/native_cad.py`; changed pot floor 164, soil 112, pole 65, section 126, reservoir 92, requested closed back 90, seed 29              |
| Node unit / fixture / mock WASM adapter tests                                          | PASS (27)                     | `node-tests.txt` from `npm test`; asserts normalized rules, stock key matching, schema, binary STL bounds, engine adapter CLI/diagnostics, source parity                            |
| JavaScript syntax                                                                      | PASS                          | `node --check` on site scripts and Vite configuration                                                                                                                               |
| Rust planner compilation + Rust fixture tests                                          | NOT RUN                       | Rust compiler, cargo and wasm-pack unavailable in originating environment                                                                                                           |
| npm dependency install / Vite bundling                                                 | NOT VERIFIED                  | Network registry access unavailable. No `node_modules`, dependency lockfiles, or production `dist` are included.                                                                    |
| Real OpenSCAD WASM execution and Manifold backend                                      | NOT RUN                       | Adapter tested with a fake engine only; independent native CAD path is not proof of WASM integration                                                                                |
| No-build browser smoke test                                                            | BLOCKED                       | `python3 tests/browser_demo.py` failed at `page.goto` with `net::ERR_BLOCKED_BY_ADMINISTRATOR` for the local HTTP URL, before app initialization. No UI pass or screenshot claimed. |
| Full built browser UI, actual 3D viewer, custom worker, ZIP                            | NOT RUN                       | Requires full dependency build and usable browser. `tests/browser_demo.py` targets source preview only; add a built-site suite.                                                     |
| Support-free FDM print, tolerance, wet load, reservoir leakage/flow, horticultural use | NOT RUN                       | No physical prototypes or actual user pot/printer measurements available. All print and use recommendations provisional.                                                            |

The native regression confirms that the web model's parameterization leads to actual changed native geometry, not merely a dimension calculator. It does not verify the browser WASM binding, package loading, actual web exports, or robustness across all parameter combinations. The JavaScript transport validator checks file structure, nonempty finite vertices and extents; it does not prove mesh manifoldness or structural safety. The default STL family and prepackaged kit are real native assets, not approximations. The schematic is explicitly illustrative. No hosted application has been deployed.

Run exact commands from the repository root:

```sh
npm test
python3 tests/native_cad.py
cargo test --manifest-path core/Cargo.toml
python3 tests/browser_demo.py
npm run build
```

For the physical plan and scope of the digital tests, see `DESIGN_HISTORY.md` sections 3 and 6 and `../cad/README.md`. For release gates, see `HANDOFF.md` section 4.
