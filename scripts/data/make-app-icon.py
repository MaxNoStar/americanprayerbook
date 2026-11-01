#!/usr/bin/env python3
"""Export the iOS home-screen icon at every size Safari and the manifest need."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

REPO = Path(__file__).resolve().parents[2]

ROOT = REPO / "public"
MASTER = REPO / "artifacts/imagine_images/c7fa432b-95fb-4c60-aa92-47935c4ea672.jpg"


def load_master() -> Image.Image:
    img = Image.open(MASTER).convert("RGB")
    # Square crop in case of stray margin, then a gentle contrast lift so the
    # cross still reads at 180px on a home screen.
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    img = img.crop((left, top, left + side, top + side))
    img = ImageEnhance.Contrast(img).enhance(1.06)
    img = ImageEnhance.Color(img).enhance(1.04)
    return img


def save(master_1024: Image.Image, path: Path, size: int) -> None:
    out = master_1024.resize((size, size), Image.Resampling.LANCZOS)
    if size <= 192:
        out = out.filter(ImageFilter.UnsharpMask(radius=0.9, percent=145, threshold=1))
    path.parent.mkdir(parents=True, exist_ok=True)
    out.save(path, format="PNG", optimize=True)
    print(path, out.size, path.stat().st_size)


def main() -> None:
    raw = load_master()
    master = raw.resize((1024, 1024), Image.Resampling.LANCZOS)
    ROOT.mkdir(parents=True, exist_ok=True)
    master.save(ROOT / "icon-1024.png", format="PNG", optimize=True)
    copies_180 = [
        ROOT / "apple-touch-icon.png",
        ROOT / "apple-touch-icon-v3.png",
        ROOT / "apple-touch-icon-precomposed.png",
        ROOT / "apple-touch-icon-180x180.png",
        ROOT / "apple-touch-icon-180x180-precomposed.png",
        ROOT / "__grok" / "icon-180.png",
    ]
    for path in copies_180:
        save(master, path, 180)
    save(master, ROOT / "apple-touch-icon-152x152.png", 152)
    save(master, ROOT / "apple-touch-icon-167x167.png", 167)
    save(master, ROOT / "apple-touch-icon-120x120.png", 120)
    save(master, ROOT / "icon-192.png", 192)
    save(master, ROOT / "icon-512.png", 512)
    save(master, ROOT / "icon-512-v3.png", 512)
    save(master, ROOT / "favicon-32.png", 32)



if __name__ == "__main__":
    main()
