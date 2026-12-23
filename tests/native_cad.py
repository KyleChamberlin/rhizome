import concurrent.futures
import json
import pathlib
import subprocess
import tempfile
from typing import NamedTuple, TypedDict, cast

import numpy as np
import trimesh
from numpy.typing import NDArray

type Floats = NDArray[np.float64]

ROOT = pathlib.Path(__file__).resolve().parents[1]
VOLUME_TOLERANCE = 0.001


class Part(TypedDict):
    file: str
    size: list[float]
    args: list[str]


class Designs(TypedDict):
    tolerance: float
    parts: list[Part]


class Solid(NamedTuple):
    extents: Floats
    bounds: Floats
    volume: float


def load_solid(path: pathlib.Path) -> Solid:
    mesh = trimesh.load_mesh(path)
    assert mesh.is_watertight, f"{path}: not watertight"
    assert mesh.is_winding_consistent, f"{path}: inconsistent winding"
    assert mesh.volume > 0, f"{path}: volume {mesh.volume}"
    assert len(mesh.split()) == 1, f"{path}: more than one body"
    return Solid(mesh.extents, mesh.bounds, mesh.volume)


def check(part: Part, tolerance: float, wasm_dir: pathlib.Path, native_dir: pathlib.Path) -> str:
    out = native_dir / part["file"]
    command = ["openscad", "--export-format", "binstl", "-o", str(out), *part["args"], str(ROOT / "cad/rhizome.scad")]
    result = subprocess.run(command, check=False, capture_output=True, text=True, timeout=180)
    if result.returncode or "ERROR:" in result.stderr:
        raise RuntimeError(result.stderr)
    native, wasm = load_solid(out), load_solid(wasm_dir / out.name)
    drift = wasm.volume / native.volume - 1
    assert np.allclose(native.extents, part["size"], rtol=0, atol=tolerance), (part, native.extents)
    assert np.allclose(wasm.bounds, native.bounds, rtol=0, atol=tolerance), (part, wasm.bounds, native.bounds)
    assert abs(drift) < VOLUME_TOLERANCE, f"{part['file']}: WASM volume differs by {drift:.3%}"
    size = " x ".join(f"{x:.2f}" for x in native.extents)
    return f"PASS {out.stem:20s} {size} mm, {native.volume / 1000:.2f} cm^3, WASM volume {drift:+.4%}"


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="rhizome-cad-") as tmp:
        wasm_dir, native_dir = pathlib.Path(tmp, "wasm"), pathlib.Path(tmp, "native")
        wasm_dir.mkdir()
        native_dir.mkdir()
        made = subprocess.check_output(["node", "tests/custom-design.mjs", str(wasm_dir)], cwd=ROOT, text=True)
        designs = cast("Designs", json.loads(made))
        with concurrent.futures.ThreadPoolExecutor() as pool:
            for line in pool.map(
                lambda part: check(part, designs["tolerance"], wasm_dir, native_dir), designs["parts"]
            ):
                print(line, flush=True)


if __name__ == "__main__":
    main()
