# /// script
# requires-python = ">=3.15"
# dependencies = ["numpy", "scipy"]
# ///

import concurrent.futures
import json
import pathlib
import subprocess
import tempfile

import numpy as np
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parents[1]
STEP = 0.5
OFFSET = 0.0137
DRAIN_HOLE_R = 5
PUDDLE_ML = 0.1
NARROWEST = 3
SOIL_OUTLET = 48


def triangles(path):
    layout = np.dtype([("normal", "<f4", 3), ("corners", "<f4", (3, 3)), ("extra", "<u2")])
    return np.frombuffer(path.read_bytes(), layout, offset=84)["corners"].astype(float)


def fill(corners, xs, ys, zs):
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


def flows_out(open_cells, outlets):
    drained = np.zeros_like(open_cells)
    below = np.zeros(open_cells.shape[:2], bool)
    for k in range(open_cells.shape[2]):
        pools, _ = ndimage.label(open_cells[:, :, k])
        leaving = np.unique(pools[(below | outlets[:, :, k]) & open_cells[:, :, k]])
        below = np.isin(pools, leaving[leaving > 0])
        drained[:, :, k] = below
    return drained


def axis(low, high):
    return np.arange(low, high, STEP) + OFFSET


def check(pole, folder):
    r, middle = pole["pole_d"] / 2, pole["anchor_x"]
    xs, ys = axis(middle - r - 6, middle + r + 6), axis(-r - 6, r + 6)
    zs = axis(-2, pole["top"])
    x, y = np.meshgrid(xs, ys, indexing="ij")
    reach = np.hypot(x - middle, y)
    solid = np.zeros((len(xs), len(ys), len(zs)), bool)
    for part in pole["parts"]:
        solid |= fill(triangles(folder / part["file"]) + [part["x"], 0, part["z"]], xs, ys, zs)
    solid |= (zs < 0)[None, None, :]
    if pole["rod_d"]:
        solid |= (reach < pole["rod_d"] / 2)[:, :, None] & (zs > 3)[None, None, :]
    wide = ndimage.distance_transform_edt(~solid, sampling=STEP) >= NARROWEST / 2
    problems = []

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


def main():
    with tempfile.TemporaryDirectory(prefix="rhizome-water-") as tmp:
        folder = pathlib.Path(tmp)
        poles = json.loads(subprocess.check_output(["node", "tests/drained-poles.mjs", tmp], cwd=ROOT, text=True))
        with concurrent.futures.ProcessPoolExecutor() as pool:
            results = list(pool.map(check, poles, [folder] * len(poles)))
    for name, problems in results:
        print(
            f"{'FAIL' if problems else 'PASS'} {name}: {'; '.join(problems) or 'water leaves through the foot and into the soil'}"
        )
    raise SystemExit(any(problems for _, problems in results))


if __name__ == "__main__":
    main()
