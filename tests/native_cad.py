# /// script
# requires-python = ">=3.15"
# dependencies = ["networkx", "numpy", "scipy", "trimesh"]
# ///
"""Check the browser's WASM CAD engine against native OpenSCAD on a non-stock design.

Native OpenSCAD 2021.01 (CGAL) is an independent oracle for the Manifold-based WASM
engine. The two triangulate differently, so compare topology, extents and volume,
never bytes. Passing says nothing about printability or strength.
"""

import concurrent.futures
import json
import pathlib
import subprocess
import tempfile

import numpy as np
import trimesh

ROOT = pathlib.Path(__file__).resolve().parents[1]
EXTENT_TOLERANCE_MM = 0.6  # plan sizes are nominal; matches the check in site/app.js
ENGINE_TOLERANCE_MM = 0.01
VOLUME_TOLERANCE = 0.001


def load_solid(path):
    mesh = trimesh.load(path, force="mesh")
    assert mesh.is_watertight, f"{path}: not watertight"
    assert mesh.is_winding_consistent, f"{path}: inconsistent winding"
    assert mesh.volume > 0, f"{path}: volume {mesh.volume}"
    assert len(mesh.split()) == 1, f"{path}: more than one body"
    return mesh


def check(part, wasm_dir, native_dir):
    out = native_dir / f"{part['id']}.stl"
    command = ["openscad", "--export-format", "binstl", "-o", str(out), *part["args"], str(ROOT / "cad/rhizome.scad")]
    result = subprocess.run(command, check=False, capture_output=True, text=True, timeout=180)
    if result.returncode or "ERROR:" in result.stderr:
        raise RuntimeError(result.stderr)
    native, wasm = load_solid(out), load_solid(wasm_dir / out.name)
    drift = wasm.volume / native.volume - 1
    assert np.allclose(native.extents, part["size"], atol=EXTENT_TOLERANCE_MM), (part, native.extents)
    assert np.allclose(wasm.bounds, native.bounds, atol=ENGINE_TOLERANCE_MM), (part, wasm.bounds, native.bounds)
    assert abs(drift) < VOLUME_TOLERANCE, f"{part['id']}: WASM volume differs by {drift:.3%}"
    size = " x ".join(f"{x:.2f}" for x in native.extents)
    return f"PASS {part['id']:12s} {size} mm, {native.volume / 1000:.2f} cm^3, WASM volume {drift:+.4%}"


with tempfile.TemporaryDirectory(prefix="rhizome-cad-") as tmp:
    wasm_dir, native_dir = pathlib.Path(tmp, "wasm"), pathlib.Path(tmp, "native")
    wasm_dir.mkdir()
    native_dir.mkdir()
    parts = json.loads(subprocess.check_output(["node", "tests/custom-design.mjs", str(wasm_dir)], cwd=ROOT, text=True))
    with concurrent.futures.ThreadPoolExecutor() as pool:
        for line in pool.map(lambda part: check(part, wasm_dir, native_dir), parts):
            print(line, flush=True)
