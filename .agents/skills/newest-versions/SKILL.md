---
name: newest-versions
description: Find and pin the newest release of anything the project depends on. Use before adding, updating, recommending or writing down a version of a library, framework, tool, SDK, runtime, action or image.
---

# Use the newest version

Never take a version from memory, an example, a blog or a search result. What you remember is out of date. Look it up in
this session, at the official source, and pin exactly that.

1. **Look up** the newest stable release where the project publishes it:

   | Kind           | Source                                                        | Field                                |
   | -------------- | ------------------------------------------------------------- | ------------------------------------ |
   | npm            | `https://registry.npmjs.org/<name>`                           | `dist-tags.latest`                   |
   | Rust crate     | `https://crates.io/api/v1/crates/<name>`                      | `crate.max_stable_version`           |
   | Python package | `https://pypi.org/pypi/<name>/json`                           | `info.version`                       |
   | GitHub release | `https://api.github.com/repos/<owner>/<repo>/releases/latest` | `tag_name`                           |
   | Node.js        | `https://nodejs.org/dist/index.json`                          | first `version` without a `-` suffix |
   | Rust           | `https://static.rust-lang.org/dist/channel-rust-stable.toml`  | `[pkg.rust] version`                 |
   | Anything else  | the download or release page of the project itself            |                                      |

2. **Read** the release notes and the current documentation of that version. The API you remember may be gone.

3. **Pin** the exact version you found, and commit the lockfile:
   - npm: `pnpm add --save-exact <name>@<version>`. Without the version, pnpm silently picks an older one when the
     newest is less than a day old. Commit the exception it writes to `pnpm-workspace.yaml`.
   - Tools: a line in `mise.toml`. Do not rely on `mise latest`; it can lag behind the release.
   - Rust: `cargo add --manifest-path core/Cargo.toml <name>@<version>`.
   - Python: `uv add <name>==<version>`.

4. **Check** with `mise run check`.

5. **Report** the version, the source you read and the release date.

A pre-release counts only when the project has no stable release. If the newest version does not work here, stop and
tell the user what breaks. Do not settle for an older one on your own.

## Updating what is already here

`mise run update` moves nearly everything. Look these up yourself, because it does not move them:

- OpenSCAD in `mise.toml`: the version and the three download addresses.
- The CAD engine in `mise.toml`: version, address and checksum, and the link in `site/index.html`. A new release also
  needs its `COPYING` in `site/vendor/openscad`.
- A new major version of a crate, and `wasm-bindgen` in `core/Cargo.toml`, which must equal the version in `mise.toml`.
- The actions in `.github/workflows`, pinned to exact releases.
- Anything released in the last day.
