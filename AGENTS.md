# AGENTS.md — RHIZOME continuation contract

## Mission and current state

Continue an original, open-source, pot-independent, modular moss pole for Monstera cuttings. Build a reliable static browser configurator that exports the user's actual customized, support-free-print-oriented parts. User values organic root-entry geometry, structural anchor reliability, modularity, and simple reproducibility. This is an implementation handoff, not a greenfield brainstorm.

Read, in order:

1. `docs/DESIGN_HISTORY.md` — original user brief, design rationale, decisions, iteration/inflection points, and unresolved physical questions.
2. `docs/HANDOFF.md` — architecture, known issues, build and release gates, prioritized backlog, acceptance criteria.
3. `cad/README.md`, `cad/rhizome.scad`, `cad/docs/*validation.txt` — actual CAD, dimensions and existing digital evidence.
4. `docs/VALIDATION.md` — what passed versus what was blocked/unrun.

## Non-negotiable invariants

- No backend, user accounts, API keys, server-side CAD, or required cloud compute. All customer geometry must be computed on their device. Build-time dependency downloads are fine; production assets should be same-origin.
- Preserve `cad/rhizome.scad` as the single authoritative solid-geometry source until a deliberate, tested migration. Keep the OpenSCAD desktop workflow available.
- The stock default is a real, validated STL family, **not** a substitute for a changed geometry configuration. Never present old meshes as the result of an edited design.
- All mating parts in one stack share pole diameter and connector settings. Do not scale STL meshes to synthesize dimensions. Installed height uses shoulders, not raw STL bounding-box heights.
- Keep off-center anchor and strong collar load path; bury a closed base to the soil line; protect the optional measured, plain continuous reinforcement shaft path; root sections must retain organic open apertures and the detachable top watering cap.
- Do not silently weaken a connector, truncate a part to fit a printer, or treat a minimum fit dimension as a safe maximum load. Preserve support-free intent and distinguish native manifold validation from physical testing.
- No copying proprietary reference meshes. Retain original hardware license/notice and handle GPL engine distribution explicitly.
- Don't claim a test was passed merely because a test file exists. Report exact commands, results, and remaining limitations.

## First action in a capable harness

Use a toolchain/network-enabled environment. Install pinned dependencies, compile Rust, run both test suites, bundle, and exercise actual custom STL export in a browser. Test `localhost` and static subpath hosting, including the default kit, a 50 mm no-rod kit, an 80 mm closed-back kit, and the non-default native regression design. Compare the generated meshes against the independent OpenSCAD oracle (topology, dimensions, volumes; not byte identity). Fix integration, commit lockfiles, and capture screenshots plus browser test evidence. Do not switch CAD engines or redesign connectors merely to bypass an integration failure. See P0 in the handoff for the exact exit gates.

## Development workflow

Start with `npm test` and `cargo test --manifest-path core/Cargo.toml`. Run `npm run test:native` for geometry-affecting changes. For CAD updates, regenerate stock STLs, stock ZIP and all mirrored assets; update CAD version, fixtures, and docs together. Any change to diameter, thread shape, pitch, turns, or gap rules must receive connector-family regression tests and a compatibility note. Never edit an STL by hand as the source of truth. For all material decisions, append an ADR or dated note to the design history, including whether a choice is user-directed, proposed, or empirically tested.

Prefer maintained libraries to custom CSG, meshing, ZIP, rendering and geometry algorithms. The current implementation is intentionally a small Rust domain core plus vanilla JS UI, Three.js and OpenSCAD WASM; adding Leptos or replacing the engine requires a justified tradeoff rather than a stylistic rewrite.
