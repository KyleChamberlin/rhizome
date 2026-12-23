#!/usr/bin/env -S uv run
"""Export a matching part family. Requires uv and OpenSCAD on PATH."""

# SPDX-License-Identifier: CERN-OHL-P-2.0
import argparse
import json
import pathlib
import re
import subprocess
from typing import cast

ROOT = pathlib.Path(__file__).resolve().parents[1]
PARTS = ["anchor", "base", "section", "reservoir", "lid", "rod_guide", "test_male", "test_female"]


class Options:
    preset: str
    set: list[str]
    parts: list[str] | None
    out: pathlib.Path
    openscad: str


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--preset", default="Default 65 mm")
    p.add_argument(
        "--set",
        action="append",
        default=[],
        metavar="NAME=VALUE",
        help="Override an OpenSCAD numeric or boolean parameter; repeat as needed.",
    )
    p.add_argument("--parts", nargs="+", choices=PARTS, default=None)
    p.add_argument("--out", type=pathlib.Path, default=ROOT / "generated")
    p.add_argument("--openscad", default="openscad")
    args = p.parse_args(namespace=Options())
    saved = json.loads((ROOT / "rhizome.json").read_text())
    presets = cast("dict[str, dict[str, str]]", saved["parameterSets"])
    if args.preset not in presets:
        p.error("Unknown preset. Choose from: " + ", ".join(presets))
    settings = dict(presets[args.preset])
    settings.pop("part", None)
    source = (ROOT / "rhizome.scad").read_text()
    names = set(re.findall(r"^([a-zA-Z_]\w*)\s*=.*?;", source.split("/* [Hidden] */")[0], re.MULTILINE)) - {"part"}
    for override in args.set:
        key, sep, value = override.partition("=")
        if (
            not sep
            or key not in names
            or not re.fullmatch(r"(?:true|false|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)", value)
        ):
            p.error("Invalid parameter override: " + override)
        settings[key] = value
    parts = args.parts or [x for x in PARTS if x != "rod_guide" or settings.get("reinforcement", "true") != "false"]
    args.out.mkdir(parents=True, exist_ok=True)
    defines = [x for k, v in settings.items() for x in ("-D", f"{k}={v}")]
    for part in parts:
        out = args.out / f"{part}.stl"
        if out.exists():
            out.unlink()
        cmd = [
            args.openscad,
            "--export-format",
            "binstl",
            "-o",
            str(out),
            *defines,
            "-D",
            f'part="{part}"',
            str(ROOT / "rhizome.scad"),
        ]
        print(f"Exporting {part} -> {out}", flush=True)
        subprocess.run(cmd, check=True)
        if not out.is_file() or out.stat().st_size < 84:
            raise SystemExit(f"No STL generated for {part}")
    (args.out / "parameters.json").write_text(
        json.dumps({"preset": args.preset, "parameters": settings, "parts": parts}, indent=2) + "\n"
    )


if __name__ == "__main__":
    main()
