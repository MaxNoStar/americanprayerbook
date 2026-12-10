#!/usr/bin/env python3
"""Export the home-screen and browser icons at every size Safari and the manifest need.

The master is public/icon-1024.png. It was made once from an original painting,
which is not kept in the repository, by a square crop and a gentle lift of
contrast and color so that the cross still reads at 180px on a home screen.
This script makes the smaller sizes from that master and leaves the master as
it is, so running it again gives the same icons.

Usage: python3 scripts/data/make-app-icon.py [output-folder]
The output folder defaults to public/.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageFilter

REPO = Path(__file__).resolve().parents[2]

MASTER = REPO / "public" / "icon-1024.png"


def save(master_1024: Image.Image, path: Path, size: int) -> None:
    out = master_1024.resize((size, size), Image.Resampling.LANCZOS)
    if size <= 192:
        out = out.filter(ImageFilter.UnsharpMask(radius=0.9, percent=145, threshold=1))
    path.parent.mkdir(parents=True, exist_ok=True)
    out.save(path, format="PNG", optimize=True)
    print(path, out.size, path.stat().st_size)


def main() -> None:
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / "public"
    master = Image.open(MASTER).convert("RGB")
    if master.size != (1024, 1024):
        raise SystemExit(f"{MASTER} should be 1024 by 1024, not {master.size}")
    for name in (
        "apple-touch-icon.png",
        "apple-touch-icon-v3.png",
        "apple-touch-icon-precomposed.png",
        "apple-touch-icon-180x180.png",
        "apple-touch-icon-180x180-precomposed.png",
    ):
        save(master, root / name, 180)
    save(master, root / "apple-touch-icon-152x152.png", 152)
    save(master, root / "apple-touch-icon-167x167.png", 167)
    save(master, root / "apple-touch-icon-120x120.png", 120)
    save(master, root / "icon-192.png", 192)
    save(master, root / "icon-512.png", 512)
    save(master, root / "icon-512-v3.png", 512)
    save(master, root / "favicon-32.png", 32)


if __name__ == "__main__":
    main()
