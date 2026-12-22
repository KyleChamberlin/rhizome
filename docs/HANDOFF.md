# Engineering handoff — RHIZOME Designer

**App 0.2.0-alpha.1 / CAD 0.1.0 · 2026-12-20**

This is the continuation brief for an autonomous coding harness with network access, Rust, Node, and a usable browser. Read `../AGENTS.md` and `DESIGN_HISTORY.md` first. The source MVP exists; the complete WebAssembly application was not built or run here. This document does not represent a production-ready deployment.

## 1. Product scope and current deliverables

Create a responsive, no-backend configurator for the original open-hardware moss pole. User can enter physical measurements, choose a common pole diameter and installed section length/count, configure a wick tank and optional reinforcement, check constraints and printer envelope, preview assembled/exploded parts and download the exact matching STL family. Ship the CAD source, parameters, calibration coupons, print manifest and instructions with the kit. Make changes easy to reproduce and share. The hardware itself must still meet the original functional and aesthetic brief; see design history.

Implemented source includes a dark, earthy responsive UI, dimensional schematic, three presets, advanced clearances and pattern parameters, Rust/JS plan implementations, worker/engine adapter, actual STL viewer adapter, individual downloads, ZIP adapter, JSON persistence via files, default matching stock meshes, and test fixtures. There are no forms that send data to a backend. The stock pre-generated assets are only valid when the normalized geometry key matches all default CAD-exposed parameters. Do not substitute these for customized output.

### Scope decisions not specified verbatim by the user

- App UI uses vanilla JS rather than Leptos (earlier proposed); Rust compiled to WASM owns the domain planner in the full build. The original CAD engine is OpenSCAD C++ WASM, not Rust. User allowed JS/TS/Rust libraries. This is a deliberate MVP hybrid, not a fully Rust-native app.
- Standard preset defaults to a 65 mm pole, 2 sections, and 220 x 220 x 250 print envelope; not measured from the user's actual pot or printer. The user must enter measurements.
- Web input ranges are conservative MVP limits to bound work, not structural ratings. Current UI exposes equal-length repeated sections, not a mixed-length schedule, and always includes the cap, lid and fit coupons; native CAD can export individually.
- Static preview is deliberately dependency-free and limited; it is not the full WASM app. Source preview must not claim to generate custom geometry.
- App code uses MIT; original hardware is CERN-OHL-P-2.0; dependency compliance and name clearance remain release tasks.

## 2. Architecture and library selection

```text
HTML/CSS + vanilla JS       input events, snapshot/state, accessibility, presentation
          |
Rust core (wasm-bindgen)    dimension rules, bounds, parts, print sizes, errors/warnings
          |                 JS reference planner only for source/no-build demo
          v
Validated config / CAD key
          |
          +--> stock assets ONLY when exact default CAD key matches
          |
          +--> dedicated module Worker
                 fetch trusted versioned rhizome.scad
                 fixed numeric/boolean -D overrides and allowlisted part id
                 OpenSCAD WASM -> Manifold backend -> binary STL
                 validate bytes/bounds, transfer buffers back
          |
Matched kit (atomic commit after all unique part exports)
          +--> Three.js STLLoader + OrbitControls: true mesh view, assembled/exploded
          +--> Blob STL downloads; fflate ZIP + manifest + editable CAD/preset/README/license
```

`cad/rhizome.scad` remains the single solid geometry definition. The Rust planner is a domain model, not a CAD kernel. Avoid implementing your own CSG/triangulator. Three.js, fflate and the WASM engine are well-defined adapter boundaries so alternatives can be swapped if evidence supports it. The direct npm dependencies are pinned in `package.json`: `@lofcz/openscad-wasm@0.0.2`, `three@0.180.0`, `fflate@0.8.2`, Vite 7.2.2. Cargo uses serde, serde_json and wasm-bindgen; lockfiles are not yet generated. First confirm versions are available and APIs match installed sources. The OpenSCAD package integration is an informed but unexecuted choice; do not assume its exports, flags, asset paths, backend or resource disposal work merely because the adapter is written.

Relevant reference links for the receiving agent:

- Original OpenSCAD browser work: <https://github.com/openscad/openscad-playground> ; WASM port: <https://github.com/openscad/openscad-wasm> ; selected npm wrapper: <https://www.npmjs.com/package/@lofcz/openscad-wasm>
- Solid geometry: <https://manifoldcad.org/> ; potential Rust port: <https://github.com/larsbrubaker/manifold-rust> ; <https://crates.io/crates/manifold-rust>
- Organic/implicit future exploration: <https://github.com/larsbrubaker/tessellation> ; <https://github.com/timschmidt/csgrs>
- JS CAD alternatives: <https://jscad.app/> and <https://replicad.xyz/>
- UI/runtime: <https://rustwasm.github.io/wasm-bindgen/> ; <https://rustwasm.github.io/wasm-pack/> ; <https://vite.dev/> ; <https://threejs.org/docs/> ; <https://github.com/101arrowz/fflate>
- Existing configurator inspiration: <https://openscad.app/> and <https://ochafik.com/openscad2/>

Earlier investigation considered a Leptos/Trunk Rust UI, JSCAD, replicad, Manifold TS/WASM, manifold-rust and csgrs. OpenSCAD reuse minimizes duplicate hardware implementation and retains the maker workflow. A pure-Rust kernel is a long-term option, not a proven upgrade: compare browser artifact size, actual generation performance, manifold validity, joint fit, geometry fidelity, and licensing before migration. JSCAD could replace more of the stack but would require a complete geometry port. Replicad may be unnecessarily heavy for mesh output. Benchmark before selecting alternatives; library capability claims are not proof that RHIZOME's exact geometry will work.

## 3. Implementation map

| File                                     | Responsibility                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core/src/lib.rs`                        | Typed Rust config, planner, constraints, print envelopes, capacity/height, parts/quantities, `plan_json` wasm-bindgen entry                            |
| `site/model.js`                          | JS reference planner for dependency-free preview, defaults/presets, strict numeric/boolean normalization, CAD key, SCAD args, schema and preset export |
| `site/rust-adapter.js`                   | Load generated Rust WASM and marshal JSON                                                                                                              |
| `site/index.html`, `style.css`, `app.js` | Static layout, form state, rendering, diagnostics, download orchestration, cancellation/stale guards, schematic fallback                               |
| `site/cad-adapter.js`, `cad-job.js`      | Engine package boundary; fresh module per export, trusted SCAD source + `-D`, check exit/diagnostics and binary STL                                    |
| `site/cad-worker.js`                     | One job per Worker, sequential unique part renders, progress/error messages and transferable bytes; termination for cancel                             |
| `site/stl.js`                            | Binary structure, finite coordinates, extents check; **not** manifold testing                                                                          |
| `site/viewer.js`                         | Three.js STL-based assembly placement, component view, orbit controls and disposal                                                                     |
| `site/zip-adapter.js`                    | fflate archive; per-kit source, config/preset, manifest, instructions and license                                                                      |
| `scripts/copy-assets.mjs`                | Copy assets into `dist`, guard SCAD mirror equality                                                                                                    |
| `cad/`                                   | Complete previous hardware project, native exporter and validator, stock STLs and documentation                                                        |
| `tests/`                                 | JS unit and mock adapter tests, planner fixtures (shared with Rust), native CLI oracle and browser source-preview smoke test                           |

### Data contract

`Config` contains `pot_bottom_d`, `pot_path_min_d`, `anchor_d_override`, `soil_height`, `pole_d`, `section_length`, `section_count`, `reservoir_height`, `reinforcement`, `rod_d`, `closed_back_deg`, `organic_seed`, `thread_radial_gap`, `thread_axial_gap`, `bark_relief`, `bed_x`, `bed_y`, `bed_z`. Geometry args exclude quantity and printer dimensions. All physical values use mm, except angles/degrees, counts and boolean. Config is normalized against a fixed schema; user-supplied text must never become raw SCAD syntax. Unknown keys are not passed to the CAD engine. Design JSON is `{schema_version:1,cad_version:"0.1.0",config:{...}}`. The OpenSCAD preset is a separate Customizer-compatible JSON format. No silent migration of incompatible versioned designs.

`Plan` contains normalized config, human-readable errors and warnings, dimensions (`anchor_d`, `anchor_x`, `base_h`, `thread_engagement`, `total_h`, `capacity_ml`, minimum dimensions), and `parts` of `{id,qty,size:[x,y,z],fits}`. Rust and JS must match within numeric tolerance, including validation at boundaries. SCAD asserts are still authoritative and may reject unanticipated combinations. `cadKey` serializes ordered normalized CAD params; it is conservative and may cause harmless unnecessary re-renders. Future persistent caches must also include CAD version/source hash and engine version.

`Worker` receives `{id,config,parts,source}`. Messages are `progress`, `part` (binary `Uint8Array` and bounds metadata), `done` or `error`, with matching job ID. Commit the mesh map only when all requested parts are present and validated against the plan. Reject late messages; on edit cancel work and invalidate geometry if key changes. A quantity-only or bed-only valid change may reuse exact meshes with a fresh manifest. On failure never mark a partial family as ready. One STL per unique part, quantity specified in manifest. Use printable native orientation; assembled transformations are viewer-only and must not be exported as a merged print.

## 4. Build and verification steps (P0)

1. Verify the extracted repository has `cad/rhizome.scad`, `cad/stl/*`, the mirrored assets and `core/`. Run `npm test` before editing; expected 27 passing tests in original source.
2. On a toolchain-enabled host, install Node >=22.12, stable Rust, wasm32 target and wasm-pack. `npm install`; inspect actual package exports, license, WASM binary asset loading and CLI flag support. Run `cargo test --manifest-path core/Cargo.toml`. Verify fixture tests, especially decimal rounding, exact minimum boundaries and invalid inputs. Generate/commit `package-lock.json` and `core/Cargo.lock` after confirming working resolution. Record exact toolchain versions. Avoid replacing pins with `latest` without evidence.
3. `npm run build` and `npm run preview`. Verify Vite resolves generated WASM JS and `.wasm` files, worker dynamic import, same-origin asset fetches, and relative paths with a subdirectory deployment. If WASM package does not support `--backend Manifold`, examine its actual version/help/API and select the appropriate supported flag. Do not suppress errors or fall back to stale output. If package expects particular runtime resource URLs, configure copy/locateFile appropriately. Check build and distribution sizes before shipping.
4. Use Chromium/Firefox/Android if available. Run `python3 tests/browser_demo.py` for the no-build site. Add a separate **full built-site end-to-end test** for the actual WASM path: load default kit; change section length/seed/pot diameter; generate all parts; verify non-default bytes and dimensions; inspect exact STL view, individual downloads, ZIP contents, manifest, save/import, invalid input, cancellation, editing mid-job, retry and errors. Test quantity-only edits and stale ZIP fetch races. Test 3D when WebGL is unavailable and on smaller screens. Capture screenshots of desktop and mobile. Make browser test executable portable (currently points at `/usr/bin/chromium`).
5. Validate exported binary STLs independently. Run native OpenSCAD for matching arguments (`tests/native_cad.py`, `cad/tools/export.py`) and use `trimesh` to check manifold/watertight topology, consistent winding, positive volume, single connected component and extents. WASM Manifold vs native CGAL may triangulate differently; compare geometry invariants and volume within justified tolerance, not byte-for-byte equality. Repeat at 50/65/80 diameters and boundary cases. Include sample cross-sections or signed clearance checks for the mating thread family. Verify no unintended interior holes, bad faces or degenerate elements. The current browser only checks binary format, finite coordinates and bounding boxes; enhance before broad release.
6. Test the built site disconnected from the network **after assets are served locally**. There should be no analytics, runtime CDN dependencies, third-party resource requests or server computation. Benchmark cold engine load, generation time per part/family, peak memory on desktop and mobile, cancellation responsiveness, repeated jobs and ZIP memory. Terminate workers, dispose viewer buffers, and bound input sizes. The original design prioritizes lightweight deployment, but the WASM CAD engine may be sizable; measure rather than claiming a bundle size/performance target already met.
7. Resolve third-party licenses before deployment. Inspect the exact installed OpenSCAD WASM distribution, GPL obligations and corresponding source/build recipe, and whether the app/engine combination has additional compatibility requirements. Include actual licenses and accessible corresponding source where required. Preserve the CERN-OHL-P-2.0 notice for CAD and mirrors and MIT for app code. Do not rely on this handoff as legal clearance. Never ship another vendor's CAD or brand.

### MVP release acceptance (software)

- A user can start a static site, enter a valid **non-default** design and get actual generated matching binary STLs for all applicable parts without an API/backend, while invalid combinations cannot produce a misleading kit.
- Default dimensions and at least two custom diameter families agree with the source and pass independent mesh tests. Stock output is used only for an exact geometry match. The default 65 mm / 180 mm section is 198 mm high, 177 mm anchor, soil line 120 mm, installed stack height 587.4 mm including two sections and lid; a changed section must reflect its new print size.
- All preview geometry is clearly distinguished from schematics; exact mode uses generated STL buffers, not a stylized approximate mesh. View rotates/zooms and the exploded arrangement is separate from print transforms.
- Save/reopen reproduces identical parameters. ZIP manifest contains correct quantities, files, units, version and matching SCAD preset/source. Coupons are always identified as first-print calibration, and a wrong printer envelope is actionable.
- No stale meshes, wrong manifest, partial kit, blocked main thread during CAD generation, silent engine failure or uncaught browser exception in tested paths. Actual Rust/WASM planner runs in full app; JS fallback is clearly labeled when used.
- Build can be reproduced with checked-in lockfiles and deploy to a static subpath; license/source distribution reviewed. Hardware remains explicitly labeled a prototype until physical testing below.

## 5. Known issues, limitations and risks

| Area              | Current gap                                                                                            | Required action                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Build             | No Rust toolchain, package downloads or verified production bundle here                                | First compile, inspect actual WASM package and run real browser worker                            |
| Browser           | Source smoke test blocked by admin navigation policy before page loaded                                | Run in capable browser, inspect layout, add full-build tests; don't claim UI pass yet             |
| Geometry          | Native CGAL output tested; Manifold/WASM output not tested                                             | Cross-engine mesh and connector regression; check extreme dimensions                              |
| Physics           | No physical print, strength, water or growth tests                                                     | Carry out `DESIGN_HISTORY.md` section 6; label prototype until evidence                           |
| Planner           | Rust/JS/SCAD rules duplicated; assertions final; Rust parity test unrun                                | Consolidate generated schema/fixtures where sensible; test numeric boundaries and exact formulas  |
| Pot insertion     | Floor and buried path do not guarantee anchor fits pot mouth/foot                                      | Add explicit opening measurement/check; investigate insertable segmented anchors later            |
| Pattern           | A single repeated leaf generator, mostly regular; rear angle quantized and seating clocking variable   | Improve organic variety and truthful preview/clocking guidance without compromising structure     |
| Height            | Single shared length repeated, count limited; no automatic optimal split                               | Support per-length schedules and printer-aware suggestions after MVP                              |
| Reinforcement     | Plain shaft dimensions are only a starting point; no certified load                                    | User measurement, material-specific mechanical tests, extension/disassembly path                  |
| Water             | Wicks require separate material; estimated gross volume only; soil gets drainage                       | Leak/flow tests, calibrated wick choices, clear use instructions                                  |
| Runtime           | Fresh engine instance per part is cautious but potentially slow/memory intensive; zip compression sync | Measure first; consider caching compiled module, reuse only if safe, async ZIP, resource disposal |
| UX                | No mixed lengths, persisted design gallery, URL share or camera persistence                            | Iterate after real browser flow; avoid scope creep                                                |
| Asset duplication | SCAD mirror check only; stock ZIP and STL mirrors can drift on future edits                            | Add manifest hashes/reproducible regeneration and CI checks                                       |
| Security          | Trusted bundled SCAD, allowlisted args, size limits; no CSP/review yet                                 | Harden input and worker protocol, verify dependency provenance, add suitable static CSP           |
| Open source       | Name not cleared; GPL engine licensing obligations not resolved for distribution                       | Review and document before publication                                                            |

## 6. Prioritized backlog with exit criteria

### P0 — get actual MVP working and prove it

- Complete dependency installation, Rust compile and lockfiles. Resolve real OpenSCAD WASM engine API, bundler and worker asset behavior. A custom 126 mm section export from a 164 mm pot design must produce changed, valid geometry, not a stock mesh. Test the full eight-part regression family.
- Verify parity and edge cases against `cad/rhizome.scad`, including pot narrowing, minimum soil/section/tank heights, rod incompatibility, thread clearance, bed oversize, missing values, NaN/non-number import, decimal boundaries, and the 50/80 mm presets. Record expected cases in shared fixtures.
- Add full browser test, verify downloads/ZIP and viewer, test slow/failed jobs, cancellation, multiple jobs and responsive/accessibility behavior. Source smoke test is already written but unrun due to policy.
- Add a reproducible CI/build workflow only once the real build is green. Include mesh oracle job, Rust/Node tests, headless browser smoke and static subpath check. Pin toolchain/lockfiles, verify assets/version hashes, include licensing evidence and publish only reviewed static artifacts.

### P1 — production usability and physical prototype feedback

- Print and measure coupons; use actual pot/printer measurements from the user rather than defaults. Validate real installation, strength, support-free slicing, wick performance, and organic root-access behavior. Record results before recommending maximum heights or print settings. Use a staged calibration-first download path and provide tolerances without encouraging slicer scaling.
- Implement mixed section-length planning/total target height solver, optional extension-only or individual part generation, printer profiles and explicit pot-mouth/path checks. Preserve same connector family and versioned manifests.
- Add more useful visual cutaway/transparent pot/soil line, shaft and guide details, visible actual closed-back direction, save/share design and deterministic generation caching. Clearly distinguish aesthetic schematic from exact CAD; do not invent previews for unavailable geometry.
- Optimize on measured evidence: lazy-load the viewer and CAD engine, cache individual geometry keys, stream or async package ZIPs, consider single validated engine reuse or compiled module reuse, budget memory and show useful progress. Keep static host and offline-in-use behavior.

### P2 — design language and additional hardware families

- Explore irregular rhizomatic or cellular lattice with bounded ligament, aperture and support rules; prototype visually distinct generators with same analytic connectors. Compare rendering, moss retention and print evidence. Existing leaf lattice should remain available as a compatibility preset.
- Evaluate root-preserving split-shell sections and clips, closed-back clocking, reservoir shape variants, improved wicking/dispersion and reinforced/segmented anchors. Version connector changes explicitly and keep old designs downloadable. Test compatibility, avoid false claims of universal pot fit.
- Consider 3MF (unit-aware and quantities), share links, multilingual UI and documentation, material/print-time estimator. Estimate from measured mesh/material data with appropriate caveats.
- Evaluate pure-Rust Manifold/other meshing engines only with a measured benefit. Maintain source portability and regression test the entire CAD family before removing OpenSCAD. Rust-only preference does not justify losing the original hardware features.

## 7. Receiving agent task prompt (ready to paste)

> Continue RHIZOME from the attached repository. Read AGENTS.md, docs/DESIGN_HISTORY.md, docs/HANDOFF.md, and docs/VALIDATION.md before changing anything. Preserve the pot-independent anchor, soil-line base, shared threaded interface, optional measured shaft, organic root-entry geometry, wick-fed detachable cap, and support-free print intent. Preserve the original OpenSCAD geometry source. Your first goal is to close P0: install and lock dependencies; compile the Rust WASM domain module; build the static app; confirm real OpenSCAD WASM custom STL generation through the worker; verify exported meshes against native OpenSCAD and the expected dimensions; exercise the actual viewer and kit downloads in a browser. Fix errors and add automated tests. Do not replace the geometry engine without measured evidence or silently replace custom output with stock assets. Keep all computation client-side, no backend. Clearly separate what you have verified from physical or software work that remains untested. Update the design history and validation evidence with decisions, exact commands/results, and any remaining blockers. Only then move to P1 and physical/aesthetic improvements.
