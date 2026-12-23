# Architecture and backlog

The brief and hardware rationale are in [the design history](DESIGN_HISTORY.md), decisions in [the ADRs](adr), and
evidence in [the validation notes](VALIDATION.md).

## Architecture

```text
index.html, app.ts          classic page: form, checks, downloads, cancelling, schematic
beta.html, beta/            3D beta: handles, sketch, print show, assembly
          |
core/ (Rust, WebAssembly)   dimension rules, parts, quantities, errors and warnings
          |                 site/model.ts repeats the rules for the first moments, until Rust has loaded
          v
CAD key of the normalised design
          |
          +--> stock STL files, only when the key is the standard design's
          |
          +--> cad-worker.ts   one worker per job, one fresh engine per part
                 rhizome.scad + validated -D overrides -> OpenSCAD WASM -> binary STL
                 stl.ts drops collapsed triangles, checks structure, size and closed surface
          |
Complete kit, or nothing    kit-maker.ts, shared by both pages
          +--> viewer.ts       Three.ts view of the generated files
          +--> kit.ts, zip-adapter.ts   ZIP with manifest, design, CAD source and licences
```

| File                                                                                    | Responsibility                                                                          |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `core/src/lib.rs`                                                                       | Planner; `plan_json` is the WebAssembly entry point                                     |
| `site/model.ts`                                                                         | Defaults, presets, input normalisation, CAD key and arguments, TypeScript planner       |
| `site/app.ts`                                                                           | Page state and events                                                                   |
| `site/cad-adapter.ts`, `cad-job.ts`, `cad-worker.ts`                                    | Engine boundary, one part render, the job running in a worker                           |
| `site/vendor/openscad`                                                                  | Types and licence of the CAD engine; `mise run build:engine` puts the engine there      |
| `site/stl.ts`                                                                           | Binary STL checks and clean-up                                                          |
| `site/placement.ts`                                                                     | Where each part stands in the 3D view                                                   |
| `site/kit-maker.ts`                                                                     | Stock files or the CAD worker; a checked, complete kit or an error                      |
| `site/whole-kit.ts`, `plates.ts`, `print-guide.ts`, `agent-brief.ts`, `part-picture.ts` | Everything in a kit: places on the plates, guide for people, brief for agents, pictures |
| `site/orca-project.ts`, `orca-profiles.ts`                                              | The layout file for OrcaSlicer; preset names, written by `mise run orca:profiles`       |
| `site/experience.ts`                                                                    | Switching between the classic page and the beta, with the design                        |
| `site/beta/identity.css`, `identity.ts`                                                 | Colours, type, shape and speed; explained in [IDENTITY.md](IDENTITY.md)                 |
| `site/beta/main.ts`                                                                     | The beta: the guide, Design, Print and Build; controls and printing                     |
| `site/beta/shape.ts`, `words.ts`                                                        | What each handle changes and where it stops; plain wording                              |
| `site/beta/stage.ts`, `framing.ts`, `garden.ts`, `workshop.ts`                          | Light and camera; pot, pole and plant; printer and real parts                           |
| `site/how-to.ts`, `site/beta/acts.ts`, `builder.ts`, `watering.ts`                      | Building the pole: the words, the state after each step, the scenes, water and wick     |
| `site/beta/season.ts`, `snow.ts`                                                        | The winter dress in November and December: when, and the snow itself                    |
| `site/beta/sketch.ts`                                                                   | The sketch of each part, drawn by hand to resemble the CAD model                        |
| `site/beta/species.ts`, `leaves.ts`, `plant.ts`                                         | The plants: facts and growth, leaf pictures, the climbing plant                         |
| `site/beta/saved.ts`                                                                    | Poles, last design, plant and printer kept in the browser                               |
| `site/beta/printers.ts`                                                                 | Printers by brand and model, with the sizes their makers state                          |
| `site/beta/openings.ts`                                                                 | The leaf-shaped openings for the sketch, held to the CAD file by a test                 |
| `site/kit.ts`                                                                           | Contents of a kit; also used to build the stock ZIP                                     |
| `mise/tasks/assets.ts`                                                                  | Keeps `site/assets` equal to `cad/`                                                     |

## Data contract

`Config` contains `pot_bottom_d`, `pot_path_min_d`, `anchor_d_override`, `anchor_bias`, `soil_height`, `pole_d`,
`section_length`, `section_count`, `reservoir_height`, `reinforcement`, `rod_d`, `closed_back_deg`, `organic_seed`,
`leaf_shape`, `lock_radial_gap`, `lock_axial_gap`, `bark_relief`, `bed_x`, `bed_y`, `bed_z`. Geometry args exclude
quantity and printer dimensions. All physical values use mm, except angles/degrees, counts and boolean. Config is
normalized against a fixed schema; user-supplied text must never become raw SCAD syntax. Unknown keys are not passed to
the CAD engine. Design JSON is `{schema_version:1,cad_version:"0.6.0",config:{...}}`. The OpenSCAD preset is a separate
Customizer-compatible JSON format. No silent migration of incompatible versioned designs.

`Plan` contains normalized config, human-readable errors and warnings, dimensions (`anchor_d`, `anchor_x`, `base_h`,
`connector_engagement`, `guide_seat_depth`, `total_h`, `capacity_ml`, `usable_ml`, minimum dimensions), and `parts` of
`{id,qty,size:[x,y,z],fits}`. Rust and TypeScript must match within numeric tolerance, including validation at
boundaries. SCAD asserts are still authoritative and may reject unanticipated combinations. `cadKey` serializes ordered
normalized CAD params; it is conservative and may cause harmless unnecessary re-renders. Future persistent caches must
also include CAD version/source hash and engine version.

`Worker` receives `{config,parts,source}`. Messages are `progress`, `part` (binary `Uint8Array` and bounds metadata),
`done` or `error`. Each job has its own worker, which is stopped when the job ends. Commit the mesh map only when all
requested parts are present and validated against the plan. Reject late messages; on edit cancel work and invalidate
geometry if key changes. A quantity-only or bed-only valid change may reuse exact meshes with a fresh manifest. On
failure never mark a partial family as ready. One STL per unique part, quantity specified in manifest. Use printable
native orientation; assembled transformations are viewer-only and must not be exported as a merged print.

## Known gaps

| Area        | Gap                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| Audience    | The classic page assumes printing knowledge ([ADR 3](adr/0003-serve-growers-who-have-never-3d-printed.md)) |
| Pot         | Only the beta asks for the pot opening; on the classic page an anchor may not fit through it               |
| Physical    | Nothing has been printed or tested                                                                         |
| Planner     | Rules exist three times, held together by tests ([ADR 9](adr/0009-plan-in-rust-with-a-javascript-twin.md)) |
| Hardware    | The lock has not been printed; how fast a wick waters the moss is not measured; the rod needs a load test  |
| Runtime     | A fresh engine per part is safe but slow; the ZIP is built on the main thread                              |
| Security    | No content security policy for the hosted site                                                             |
| Publication | The name RHIZOME is not cleared                                                                            |

## Backlog

### P0: a grower can use it without help

- Ask for pot measurements in plain words, with a picture of what to measure, and hide CAD settings.
- Suggest pole size and section count from the pot and the plant's height.
- Give step-by-step slicer and assembly instructions with the kit.
- Clear the name RHIZOME.

### P1 — production usability and physical prototype feedback

- Print and measure coupons; use actual pot/printer measurements from the user rather than defaults. Validate real
  installation, strength, support-free slicing, wick performance, and organic root-access behavior. Record results
  before recommending maximum heights or print settings. Use a staged calibration-first download path and provide
  tolerances without encouraging slicer scaling.
- Implement mixed section-length planning/total target height solver, optional extension-only or individual part
  generation, printer profiles and explicit pot-mouth/path checks. Preserve same connector family and versioned
  manifests.
- Add more useful visual cutaway/transparent pot/soil line, shaft and guide details, visible actual closed-back
  direction, save/share design and deterministic generation caching. Clearly distinguish aesthetic schematic from exact
  CAD; do not invent previews for unavailable geometry.
- Optimize on measured evidence: lazy-load the viewer and CAD engine, cache individual geometry keys, stream or async
  package ZIPs, consider single validated engine reuse or compiled module reuse, budget memory and show useful progress.
  Keep static host and offline-in-use behavior.

### P2 — design language and additional hardware families

- Explore irregular rhizomatic or cellular lattice with bounded ligament, aperture and support rules; prototype visually
  distinct generators with same analytic connectors. Compare rendering, moss retention and print evidence. Existing leaf
  lattice should remain available as a compatibility preset.
- Evaluate root-preserving split-shell sections and clips, closed-back clocking, reservoir shape variants, improved
  wicking/dispersion and reinforced/segmented anchors. Version connector changes explicitly and keep old designs
  downloadable. Test compatibility, avoid false claims of universal pot fit.
- Consider share links, multilingual UI and documentation, material/print-time estimator. Estimate from measured
  mesh/material data with appropriate caveats.
- Evaluate pure-Rust Manifold/other meshing engines only with a measured benefit. Maintain source portability and
  regression test the entire CAD family before removing OpenSCAD. Rust-only preference does not justify losing the
  original hardware features.
