# RHIZOME Designer

Measure a plant pot, get the files to 3D print a modular moss pole that fits it. Everything runs in the browser; there
is no server and no account. **[Open the app](https://kylechamberlin.github.io/rhizome/).**

The switch at the top opens the beta: pick your plant, pull on a 3D pot, watch the pole print itself, then see it click
together. Save a pole there to come back later for more sections or a bigger water tank.

![The printed parts of a pole](cad/docs/components.png)

A pole is a flat anchor on the pot floor, a closed base up to the soil line, rooting sections that stack as the plant
grows, and a water reservoir with a lid. Two small fit coupons come with every kit. Print them first.

The hardware is a prototype. The files have been checked digitally, but nobody has printed, loaded or watered a pole
yet. See [what has been checked](docs/VALIDATION.md).

## Run it

[mise](https://mise.jdx.dev) provides every tool, including Node, Rust and OpenSCAD.

```sh
mise trust && mise install
mise run setup
mise run dev
```

`mise run build` writes the static site to `dist/`. It can be hosted anywhere, including under a subpath. The page links
to the source of the bundled OpenSCAD engine, which is GPL-licensed; keep that link when you publish a copy.

## Work on it

```sh
mise tasks                  # everything there is to run
mise run test:unit --watch  # quick feedback on the planner and adapters
mise run test:e2e --ui      # behaviour specs, interactively
mise run lint               # every hk check on every file
mise run check              # all that the git hooks enforce
mise run update             # move every tool and dependency to its newest release
```

`mise run setup` installs the git hooks. Commits are linted and unit tested; pushes also run the browser specs and
compare the generated meshes with native OpenSCAD. On `main`, GitHub runs every test again and publishes the site only
if all pass.

| Path          | Contents                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `cad/`        | OpenSCAD model, stock STL files and [printing notes](cad/README.md)                                                        |
| `core/`       | Dimension rules in Rust, compiled to WebAssembly                                                                           |
| `site/`       | The app, with the 3D beta in `site/beta`; `site/assets` mirrors `cad/`                                                     |
| `tests/`      | Unit tests, `tests/e2e` behaviour specs and the native CAD check                                                           |
| `mise/tasks/` | Build, test and maintenance tasks                                                                                          |
| `docs/adr/`   | [Decisions](docs/adr) and their reasons                                                                                    |
| `docs/`       | [Architecture and backlog](docs/HANDOFF.md), [design history](docs/DESIGN_HISTORY.md), [visual identity](docs/IDENTITY.md) |

## Licences

The hardware, CAD files, STL files and their documentation are under CERN-OHL-P-2.0 (`cad/LICENSE`, `cad/NOTICE`). The
application code is under MIT (`LICENSE`). Bundled dependencies keep their own licences. RHIZOME is a working name, not
a cleared trademark.
