# 59. Run Python with uv and check its types with ty

Date: 2026-12-23

## Status

Accepted

## Context

Kyle asked for all Python to use uv, ty and ruff, with consistent types. There are four scripts: two CAD tools and two
checks. uv ran them already, but each in its own way: two named their packages in the file, only one of those had a
lockfile, one got its packages from the command line, and the README used `pip`. No function had types.

## Decision

The three tools are Kyle's choice, the rest is the agent's.

- **One project.** `pyproject.toml` holds the packages, pinned exactly, and the settings of ruff and ty. `uv.lock` is
  the only lockfile. Tasks use `uv run --locked`.
- **ty with every rule on,** as errors. Nobody can add a value without a known type to a typed variable or return it.
- **ruff asks for a type on every parameter and return value** and refuses `Any`.
- **Types start at the edge.** JSON from Node gets a `TypedDict` through one `cast`. Command line options go into a
  class of our own, because the one from `argparse` accepts any name. Measurements from trimesh go into a `NamedTuple`,
  because ty cannot see the types of its cached properties.
- `mise run lint:types` syncs the packages and runs ty. The hook does it for every commit that touches Python.

ty can also read packages named inside a script, but only in a preview. That is why the scripts have none any more.

## Consequences

- A `cast` is a promise. If Node starts to print other JSON, ty does not notice; the script fails when it runs.
- An array type names the kind of number, not the shape. ty is less strict with arrays for that reason.
- The CAD tools need uv and the packages of the project now, also the one that got by with Python alone.
- A new version of ty can bring new rules that fail at once.
- The workflow does not run ty. Lint checks stay in the hooks ([ADR 42](0042-publish-only-what-passed-every-test.md)).
