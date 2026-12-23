import concurrent.futures
import json
import pathlib
import subprocess
import tempfile
from typing import TypedDict, cast

import numpy as np
from numpy.typing import NDArray
from scipy import ndimage

type Floats = NDArray[np.float64]
type Cells = NDArray[np.bool]

ROOT = pathlib.Path(__file__).resolve().parents[1]
STEP = 0.5
OFFSET = 0.0137
DRAIN_HOLE_R = 5
PUDDLE_ML = 0.1
NARROWEST = 3
SOIL_OUTLET = 48
PILOT_INSET = 5.2
WALL = 3.2
OPENINGS_START = 9


class Placed(TypedDict):
    file: str
    x: float
    z: float
    flipped: bool


class Pole(TypedDict):
    name: str
    parts: list[Placed]
    anchor_d: float
    anchor_x: float
    pole_d: float
    soil_height: float
    pot_bottom_d: float
    top: float
    rod_d: float


def triangles(path: pathlib.Path) -> Floats:
    layout = np.dtype([("normal", "<f4", 3), ("corners", "<f4", (3, 3)), ("extra", "<u2")])
    return np.frombuffer(path.read_bytes(), layout, offset=84)["corners"].astype(float)


def standing(part: Placed, folder: pathlib.Path) -> Floats:
    corners = triangles(folder / part["file"])
    return (corners * [1, -1, -1] if part["flipped"] else corners) + [part["x"], 0, part["z"]]


def fill(corners: Floats, xs: Floats, ys: Floats, zs: Floats) -> Cells:
    crossings = np.zeros((len(xs), len(ys), len(zs) + 1), np.int16)
    for a, b, c in corners:
        area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(area) < 1e-9:
            continue
        low, high = np.minimum(np.minimum(a, b), c), np.maximum(np.maximum(a, b), c)
        i = slice(np.searchsorted(xs, low[0]), np.searchsorted(xs, high[0]))
        j = slice(np.searchsorted(ys, low[1]), np.searchsorted(ys, high[1]))
        x, y = np.meshgrid(xs[i], ys[j], indexing="ij")
        if not x.size:
            continue
        v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area
        w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area
        inside = (v >= 0) & (w >= 0) & (v + w <= 1)
        z = a[2] + v * (b[2] - a[2]) + w * (c[2] - a[2])
        at = np.searchsorted(zs, z[inside])
        p, q = np.nonzero(inside)
        np.add.at(crossings, (p + i.start, q + j.start, at), int(np.sign(area)))
    return np.cumsum(crossings, axis=2)[:, :, :-1] != 0


def flows_out(open_cells: Cells, outlets: Cells) -> Cells:
    drained = np.zeros_like(open_cells)
    below = np.zeros(open_cells.shape[:2], bool)
    for k in range(open_cells.shape[2]):
        pools, _ = ndimage.label(open_cells[:, :, k])
        leaving = np.unique(pools[(below | outlets[:, :, k]) & open_cells[:, :, k]])
        below = np.isin(pools, leaving[leaving > 0])
        drained[:, :, k] = below
    return drained


def axis(low: float, high: float) -> Floats:
    return np.arange(low, high, STEP) + OFFSET


def runs_down(open_cells: Cells, rain: Cells) -> Cells:
    wet = np.zeros_like(open_cells)
    falling = rain
    for k in range(open_cells.shape[2] - 1, 0, -1):
        here = open_cells[:, :, k]
        falling = falling & here
        held = here & ~open_cells[:, :, k - 1]
        pools, _ = ndimage.label(held)
        filled = np.unique(pools[falling & held])
        pool = np.isin(pools, filled[filled > 0])
        falling = falling | pool | (ndimage.binary_dilation(pool) & here)
        wet[:, :, k] = falling
    return wet


def seeps_out(pole: Pole, folder: pathlib.Path) -> bool:
    r, middle, joint = pole["pole_d"] / 2, pole["anchor_x"], pole["soil_height"]
    xs, ys, zs = axis(middle - r - 2, middle + r + 2), axis(-r - 2, r + 2), axis(joint - 25, joint + 20.3)
    x, y = np.meshgrid(xs, ys, indexing="ij")
    reach = np.hypot(x - middle, y)
    solid = np.zeros((len(xs), len(ys), len(zs)), bool)
    for part in pole["parts"]:
        solid |= fill(standing(part, folder), xs, ys, zs)
    if pole["rod_d"]:
        solid |= (reach < pole["rod_d"] / 2)[:, :, None]
    seam = np.searchsorted(zs, joint)
    solid[:, :, seam] &= reach < r - PILOT_INSET
    solid |= (reach > r - WALL)[:, :, None] & (zs > joint + OPENINGS_START)[None, None, :]
    wet = runs_down(~solid, reach < r - WALL)
    return bool((wet & (reach > r)[:, :, None]).any())


def check(pole: Pole, folder: pathlib.Path) -> tuple[str, list[str]]:
    r, middle = pole["pole_d"] / 2, pole["anchor_x"]
    xs, ys = axis(middle - r - 6, middle + r + 6), axis(-r - 6, r + 6)
    zs = axis(-2, pole["top"])
    x, y = np.meshgrid(xs, ys, indexing="ij")
    reach = np.hypot(x - middle, y)
    solid = np.zeros((len(xs), len(ys), len(zs)), bool)
    for part in pole["parts"]:
        solid |= fill(standing(part, folder), xs, ys, zs)
    solid |= (zs < 0)[None, None, :]
    if pole["rod_d"]:
        solid |= (reach < pole["rod_d"] / 2)[:, :, None] & (zs > 3)[None, None, :]
    wide = ndimage.distance_transform_edt(~solid, sampling=STEP) >= NARROWEST / 2
    problems: list[str] = []

    inside = wide & (reach < r - 1)[:, :, None]
    floor = np.zeros_like(inside) | (zs < 2)[None, None, :]
    left = inside & ~flows_out(inside, floor)
    puddle = left.sum() * STEP**3 / 1000
    if puddle > PUDDLE_ML:
        heights = zs[np.nonzero(left.any(axis=(0, 1)))[0]]
        problems.append(
            f"{puddle:.1f} ml cannot leave through the foot, at {heights.min():.0f} to {heights.max():.0f} mm"
        )

    ground = (zs > 6) & (zs < pole["soil_height"] - 5)
    route = wide & (zs > 6)[None, None, :] & ((reach < r - 1)[:, :, None] | ground[None, None, :])
    soil = (reach > r + 2)[:, :, None] & ground[None, None, :]
    left = inside & (zs > 6)[None, None, :] & ~flows_out(route, soil)
    stuck = (left & (zs > SOIL_OUTLET)[None, None, :]).sum() * STEP**3 / 1000
    if stuck > PUDDLE_ML:
        problems.append(f"{stuck:.1f} ml above the soil drains cannot reach the soil")

    if seeps_out(pole, folder):
        problems.append("water running down the inside gets into the lock and out at the seam")

    a = pole["anchor_d"] / 2
    xs = ys = axis(-a - 2, a + 2)
    under = ~fill(triangles(folder / pole["parts"][0]["file"]), xs, ys, np.array([1.0]))[:, :, 0]
    x, y = np.meshgrid(xs, ys, indexing="ij")
    out = np.hypot(x, y)
    pools, count = ndimage.label(under)
    edge = np.unique(pools[(out > a + 0.5) & under])
    cut_off = [n for n in range(1, count + 1) if n not in edge]
    if cut_off:
        problems.append(f"{len(cut_off)} pools under the foot cannot reach its edge")
    if not np.isin(pools[out < DRAIN_HOLE_R], edge[edge > 0]).any():
        problems.append("the foot covers a drain hole in the middle of the pot")
    return pole["name"], problems


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="rhizome-water-") as tmp:
        folder = pathlib.Path(tmp)
        made = subprocess.check_output(["node", "tests/drained-poles.ts", tmp], cwd=ROOT, text=True)
        poles = cast("list[Pole]", json.loads(made))
        with concurrent.futures.ProcessPoolExecutor() as pool:
            results = list(pool.map(check, poles, [folder] * len(poles)))
    for name, problems in results:
        print(
            f"{'FAIL' if problems else 'PASS'} {name}: {'; '.join(problems) or 'water leaves through the foot and into the soil'}"
        )
    raise SystemExit(any(problems for _, problems in results))


if __name__ == "__main__":
    main()
