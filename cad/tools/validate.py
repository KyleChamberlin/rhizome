#!/usr/bin/env -S uv run
"""Basic exported mesh QA."""

# SPDX-License-Identifier: CERN-OHL-P-2.0
import argparse
from pathlib import Path

import numpy as np
import trimesh


class Options:
    directory: Path


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("directory", nargs="?", type=Path, default=Path(__file__).resolve().parents[1] / "stl")
    args = p.parse_args(namespace=Options())
    failed = False
    paths = sorted(args.directory.glob("*.stl"))
    if not paths:
        raise SystemExit("No STLs found")
    for path in paths:
        m = trimesh.load_mesh(path)
        n = len(m.split(only_watertight=False))
        tiny = int(np.sum(m.area_faces < 1e-10))
        ok = bool(m.is_watertight and m.is_winding_consistent and m.volume > 0 and n == 1 and tiny == 0)
        failed |= not ok
        print(
            f"{path.name:24} {'PASS' if ok else 'CHECK'}  {len(m.faces):7} triangles  {m.extents.round(2)} mm  {m.volume / 1000:.2f} cm^3  components={n} tiny={tiny}"
        )
    raise SystemExit(int(failed))


if __name__ == "__main__":
    main()
