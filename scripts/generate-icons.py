#!/usr/bin/env python3
"""Generate the single canonical HERACLES logo SVGs, PNGs, Apple Touch Icons, and ICO.

Produces root canonical icons in public/ for the minimalist Heracles wearing
the Nemean Lion pelt coin emblem.
"""

import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def build_canonical_svg(scale: float = 1.0) -> str:
    transform = (
        f' transform="translate(50 50) scale({scale:.3f}) translate(-50 -50)"'
        if abs(scale - 1.0) > 1e-4
        else ""
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <rect width="100" height="100" fill="#F2ECE6"/>
  <defs>
    <clipPath id="heracles-coin-clip">
      <circle cx="50" cy="50" r="41.2"/>
    </clipPath>
  </defs>
  <g{transform}>
    <circle cx="50" cy="50" r="42" fill="#141112"/>
    <g clip-path="url(#heracles-coin-clip)">
      <path fill="#F2ECE6" d="M 17 95 C 12 80, 12 62, 16.2 45 C 20.6 26.5, 34 14.8, 51.2 14.2 C 52.6 10.6, 57.6 10.8, 59.0 14.6 C 64.6 15.0, 69.6 16.8, 73.2 19.0 L 79.8 19.4 C 82.0 19.7, 83.4 21.5, 83.0 24.4 L 81.8 30.0 C 81.2 33.0, 78.4 34.8, 74.6 35.2 L 72.2 35.4 L 69.0 42.2 L 66.6 35.4 C 60.6 33.8, 52.2 34.4, 46.6 38.4 C 41.6 42.0, 39.6 49.8, 40.4 60.2 C 41.3 72.0, 43.6 83.5, 46.2 95 Z"/>
      <path fill="#141112" d="M 53.0 14.5 C 54.0 12.7, 56.2 12.8, 56.8 14.6 C 55.6 15.6, 54.0 15.5, 53.0 14.5 Z"/>
      <path fill="#141112" d="M 80.2 21.4 L 83.4 21.6 L 82.8 24.8 C 81.4 24.4, 80.5 23.1, 80.2 21.4 Z"/>
      <path fill="#B81D2C" d="M 63.2 21.0 L 72.4 23.6 L 68.6 26.0 L 62.2 23.2 Z"/>
      <path fill="#141112" d="M 39.8 23.2 C 30.6 32.6, 26.8 47.4, 28.4 64.2 C 29.4 73.6, 31.8 82.4, 35.0 90.2 C 33.4 80.2, 32.8 69.6, 33.4 58.6 C 34.2 44.8, 37.2 32.4, 43.0 24.8 Z"/>
      <path fill="#141112" d="M 27.4 38.6 C 21.2 47.2, 18.6 58.6, 19.6 71.4 C 20.2 77.6, 21.6 83.2, 23.6 88.0 C 22.8 79.8, 22.8 71.2, 23.8 62.2 C 24.8 52.8, 26.6 44.8, 29.4 39.4 Z"/>
      <path fill="#F2ECE6" d="M 48.4 41.8 C 53.4 38.2, 60.0 38.0, 64.8 40.0 L 66.8 45.2 L 72.8 55.2 C 73.3 56.1, 72.7 57.3, 71.3 57.7 L 68.0 58.2 C 69.4 59.4, 69.4 60.8, 68.0 61.9 C 69.2 62.9, 69.2 64.3, 67.8 65.4 C 69.2 67.8, 69.0 71.5, 66.8 74.0 C 64.6 76.4, 60.8 77.2, 55.6 76.2 L 52.8 75.6 L 60.2 95 L 49.2 95 C 46.4 82.4, 44.6 69.2, 44.8 55.8 C 45.0 48.4, 46.2 43.6, 48.4 41.8 Z"/>
      <path fill="#141112" d="M 57.0 46.6 C 60.4 45.4, 64.0 45.8, 65.8 47.0 C 63.6 47.8, 60.2 47.8, 57.0 46.6 Z"/>
      <path fill="#141112" d="M 59.4 49.2 C 61.2 48.8, 63.2 49.0, 64.2 50.0 C 62.6 50.8, 60.6 50.8, 59.4 49.2 Z"/>
    </g>
    <circle cx="50" cy="50" r="41.5" stroke="#141112" stroke-width="1.4"/>
  </g>
</svg>
"""


def render_svg_to_png(svg_markup: str, master_size: int = 1024) -> Image.Image:
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    if not chrome:
        raise RuntimeError("google-chrome or chromium is required to rasterize SVG icons.")
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        html_path = tmp_dir / "icon.html"
        out_png = tmp_dir / "icon.png"
        html_path.write_text(
            f"""<!doctype html><html><head><style>
            html,body{{margin:0;padding:0;width:{master_size}px;height:{master_size}px;overflow:hidden;background:#F2ECE6;}}
            svg{{display:block;width:{master_size}px;height:{master_size}px;}}
            </style></head><body>{svg_markup}</body></html>""",
            encoding="utf-8",
        )
        subprocess.run(
            [
                chrome,
                "--headless=new",
                "--no-sandbox",
                "--disable-gpu",
                f"--window-size={master_size},{master_size}",
                f"--screenshot={out_png}",
                f"file://{html_path}",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return Image.open(out_png).convert("RGB").copy()


def main() -> None:
    standard_svg = build_canonical_svg(scale=1.0)
    maskable_svg = build_canonical_svg(scale=0.84)

    (PUBLIC / "heracles-logo.svg").write_text(standard_svg, encoding="utf-8")
    (PUBLIC / "favicon.svg").write_text(standard_svg, encoding="utf-8")

    master_std = render_svg_to_png(standard_svg, 1024)
    master_mask = render_svg_to_png(maskable_svg, 1024)

    # Apple touch icons
    master_std.resize((180, 180), Image.Resampling.LANCZOS).save(
        PUBLIC / "apple-touch-icon.png", optimize=True
    )
    master_std.resize((167, 167), Image.Resampling.LANCZOS).save(
        PUBLIC / "apple-touch-icon-167x167.png", optimize=True
    )
    master_std.resize((152, 152), Image.Resampling.LANCZOS).save(
        PUBLIC / "apple-touch-icon-152x152.png", optimize=True
    )

    # Standard & maskable PWA icons
    master_std.resize((192, 192), Image.Resampling.LANCZOS).save(
        PUBLIC / "icon-192.png", optimize=True
    )
    master_std.resize((512, 512), Image.Resampling.LANCZOS).save(
        PUBLIC / "icon-512.png", optimize=True
    )
    master_mask.resize((192, 192), Image.Resampling.LANCZOS).save(
        PUBLIC / "icon-maskable-192.png", optimize=True
    )
    master_mask.resize((512, 512), Image.Resampling.LANCZOS).save(
        PUBLIC / "icon-maskable-512.png", optimize=True
    )

    # Browser favicons & ICO
    master_std.resize((16, 16), Image.Resampling.LANCZOS).save(
        PUBLIC / "favicon-16x16.png", optimize=True
    )
    master_std.resize((32, 32), Image.Resampling.LANCZOS).save(
        PUBLIC / "favicon-32x32.png", optimize=True
    )
    master_std.resize((48, 48), Image.Resampling.LANCZOS).save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    # Remove legacy multi-variant icon folders if present
    icons_dir = PUBLIC / "icons"
    if icons_dir.exists():
        shutil.rmtree(icons_dir)

    print("Generated canonical HERACLES icons cleanly in public/")


if __name__ == "__main__":
    main()
