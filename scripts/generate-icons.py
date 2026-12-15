#!/usr/bin/env python3
"""Generate the single canonical HERACLES logo SVGs, PNGs, Apple Touch Icons, and ICO.

Produces root canonical icons in public/ for the minimalist F1-3 Heracles
profile emerging from the bottom-left edge.
"""

import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def build_canonical_svg(scale: float = 1.0) -> str:
    # Keep bottom-left anchor bleeding cleanly to the bottom edge for maskable icons
    transform = (
        f' transform="translate(46 100) scale({scale:.3f}) translate(-46 -100)"'
        if abs(scale - 1.0) > 1e-4
        else ""
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <rect width="100" height="100" fill="#F4EFE6"/>
  <g{transform}>
    <g transform="translate(-8, 12) scale(1.12)">
      <g fill="#12100E">
        <circle cx="38" cy="28" r="8"/>
        <circle cx="48" cy="23" r="8.5"/>
        <circle cx="59" cy="25" r="7"/>
        <circle cx="31" cy="38" r="8"/>
        <circle cx="30" cy="49" r="6.5"/>
        <path d="M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 52 76 L 52 90 L 32 90 L 33 63 C 33 48 37 26 48 22 Z"/>
      </g>
      <path d="M 55 37.5 L 65 38.5" stroke="#F4EFE6" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="60.5" cy="41.5" rx="2.3" ry="1.4" fill="#F4EFE6"/>
      <path d="M 29 40 C 40 32 54 29 67 32" stroke="#B82936" stroke-width="4.5" stroke-linecap="round"/>
    </g>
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
