# RHIZOME Designer

**MVP source handoff · app 0.2.0-alpha.1 · CAD 0.1.0 · 2026-12-20**

Design a modular, printable moss pole around the interior dimensions of an existing pot. The goal is a static web application that generates a matched family of printable STL files locally in the browser. The original OpenSCAD hardware project and its validated stock meshes are included unchanged under `cad/`.

**Status:** source MVP, not a released or fully tested WebAssembly build. The no-build preview is implemented; its browser smoke test was blocked by the originating environment. The custom-geometry implementation uses the OpenSCAD WASM package; Rust compilation, Vite production bundling, and end-to-end browser custom generation remain release gates. The native CAD exports and JavaScript tests passed. See `docs/VALIDATION.md` for evidence and limitations.

![Original hardware family](cad/docs/components.png)

## Start here

- **Agent:** read [`AGENTS.md`](AGENTS.md), then [`docs/DESIGN_HISTORY.md`](docs/DESIGN_HISTORY.md) and [`docs/HANDOFF.md`](docs/HANDOFF.md).
- **Maker:** use the default kit at `site/assets/default-kit.zip`, or open `cad/rhizome.scad` in OpenSCAD and export the individual parts for your measured pot. Read [`cad/README.md`](cad/README.md) before printing.
- **Web developer:** run the source preview or build the complete browser runtime using the instructions below.

### Source preview (no npm, no Rust compiler)

From the extracted repository root:

```sh
python3 -m http.server 8000 --directory site
```

Open `http://localhost:8000` in an ordinary browser. Serving static files over HTTP is necessary for ES modules and downloads; do not double-click `index.html`. This is just a file server, not an application backend.

The preview supports dimensional planning, presets, JSON import/export, OpenSCAD Customizer presets, schematic assembled/exploded views, and downloading the exact stock STL family when the CAD parameters match the default. It deliberately disables custom STL rendering and the exact Three.js viewport until the full dependency build is present. The stock ZIP is available only for the original complete configuration; changing only quantity or printer envelope can reuse the same individual STL meshes but requires the full runtime to create a new ZIP manifest.

### Full client-side build (first task for the receiving agent)

Prerequisites: Node.js >=22.12, npm, stable Rust with the `wasm32-unknown-unknown` target, `wasm-pack`, and registry access. No backend runtime is required after building. Native OpenSCAD and Python are optional for CAD regression tests.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
npm install
npm test
cargo test --manifest-path core/Cargo.toml
npm run build
npm run preview
```

`npm run build` is designed to compile the Rust planning module to WASM, bundle the JS UI, Three.js and OpenSCAD worker with Vite, and copy the version-matched CAD assets into `dist/`. Open the preview URL printed by Vite. Exercise a non-default kit before declaring the build usable. These installation/build commands were **not run successfully in the originating environment**. Generate and commit dependency lockfiles when the build is verified; direct npm dependencies are version-pinned but transitive resolution is not yet locked.

For development, `npm run dev` builds the Rust module and starts Vite. Re-run `npm run build:rust` when changing the core. Deploy the resulting `dist/` on a static host only after the release and license gates in `docs/HANDOFF.md` are met. Serve `.wasm` as `application/wasm`, test subdirectory hosting, and keep engine assets same-origin. No API keys, server-side rendering, database, accounts, or telemetry are needed.

## Repository layout

```text
AGENTS.md                  First read for an autonomous coding agent
README.md                  User/developer quick start
core/                      Rust planning, validation and wasm-bindgen bridge
site/                      HTML/CSS/JS, worker, 3D view, packaging adapters
site/assets/               Version-matched stock CAD/STLs, instructions and ZIP
cad/                       Original v0.1.0 open-hardware release, unchanged
scripts/copy-assets.mjs     Copy static assets and guard CAD source parity
tests/                     JS fixtures, adapter tests, native CAD and browser tests
docs/DESIGN_HISTORY.md      Original brief, rationale, iteration history, open issues
docs/HANDOFF.md             Architecture, release gates, prioritized work
docs/VALIDATION.md          Verified results vs blocked/unrun tests
```

## Tests

```sh
npm test                           # dependency-free Node tests
cargo test --manifest-path core/Cargo.toml
npm run test:native                # requires openscad, numpy, trimesh
python3 tests/browser_demo.py      # requires Playwright + Chromium
```

All geometry dimensions use millimeters. Section length is the installed shoulder-to-shoulder increment, not its printed height. Never mix diameter or thread settings between components, never scale exported parts in a slicer to fix threads, and print the two calibration coupons before printing a whole family. A valid manifold mesh does not establish physical printability, water retention, or a safe structural load.

## Licensing

The original hardware, CAD, STLs and accompanying hardware documentation are CERN-OHL-P-2.0; see `cad/LICENSE` and `cad/NOTICE`. New application code is offered under MIT (`LICENSE`); third-party dependencies have their own terms. The proposed OpenSCAD WASM engine is GPL-licensed, so actual distribution of a built site requires a reviewed third-party notice/source-compliance plan. Do not treat this repository's MIT license as relicensing the engine or hardware. RHIZOME is a working name, not a cleared trademark.
