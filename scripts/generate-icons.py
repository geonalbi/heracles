#!/usr/bin/env python3
"""Generate optically centered HERACLES brand crest SVGs, PNGs, and ICOs.

Produces:
  - Root default icons in public/ (optically centered Monolith H-Crest on Bone)
  - All 16 selectable crest variants (4 shapes x 4 palettes) in public/icons/<shape>-<palette>/
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

SHAPES: dict[str, list[tuple[str, list[tuple[float, float]]]]] = {
    "monolith": [
        ("primary", [(17, 39), (36, 39), (36, 89), (17, 89)]),
        (
            "primary",
            [
                (17, 32),
                (38, 11),
                (64, 11),
                (68, 17),
                (68, 11),
                (92, 35),
                (76, 35),
                (65, 24),
                (47, 24),
                (58, 35),
                (58, 82),
                (42, 66),
                (42, 32),
            ],
        ),
        ("accent", [(65, 40), (81, 40), (81, 64), (65, 48)]),
        ("primary", [(65, 57), (81, 73), (81, 89), (65, 89)]),
    ],
    "spartan": [
        ("accent", [(31, 25), (38, 11), (62, 11), (69, 25)]),
        (
            "primary",
            [
                (18, 39),
                (29, 29),
                (71, 29),
                (82, 39),
                (82, 45),
                (54.5, 45),
                (54.5, 67),
                (50, 72.5),
                (45.5, 67),
                (45.5, 45),
                (18, 45),
            ],
        ),
        ("primary", [(18, 50), (34, 50), (41.5, 57.5), (41.5, 89), (27.5, 89), (18, 76)]),
        ("primary", [(82, 50), (66, 50), (58.5, 57.5), (58.5, 89), (72.5, 89), (82, 76)]),
    ],
    "barbell": [
        ("accent", [(10, 45), (16, 45), (16, 55), (10, 55)]),
        ("primary", [(18, 28), (24, 22), (28, 22), (28, 78), (24, 78), (18, 72)]),
        ("primary", [(32, 17), (38, 11), (43, 11), (43, 89), (38, 89), (32, 83)]),
        ("accent", [(43, 44), (57, 44), (57, 56), (43, 56)]),
        ("primary", [(57, 11), (62, 11), (68, 17), (68, 83), (62, 89), (57, 89)]),
        ("primary", [(72, 22), (76, 22), (82, 28), (82, 72), (76, 78), (72, 78)]),
        ("accent", [(84, 45), (90, 45), (90, 55), (84, 55)]),
    ],
    "temple": [
        ("primary", [(12, 34), (50, 11), (88, 34), (88, 40), (12, 40)]),
        ("accent", [(36, 35), (50, 24), (64, 35)]),
        ("primary", [(19, 45), (33, 45), (33, 75), (19, 75)]),
        ("primary", [(43, 45), (57, 45), (57, 75), (43, 75)]),
        ("primary", [(67, 45), (81, 45), (81, 75), (67, 75)]),
        ("primary", [(15, 79), (85, 79), (85, 83.5), (15, 83.5)]),
        ("primary", [(11, 85.5), (89, 85.5), (89, 90), (11, 90)]),
    ],
}

# Tuned optical centers so every emblem sits dead-center inside iOS squircles
OPTICAL_CENTERS: dict[str, tuple[float, float]] = {
    "monolith": (48.4, 50.0),
    "spartan": (50.0, 51.8),
    "barbell": (50.0, 50.0),
    "temple": (50.0, 52.8),
}

PALETTES: dict[str, dict[str, str]] = {
    "bone": {"bg": "#F2ECE6", "primary": "#110D0E", "accent": "#DC1E35"},
    "obsidian": {"bg": "#110D0E", "primary": "#F2ECE6", "accent": "#EB2D44"},
    "crimson": {"bg": "#DC1E35", "primary": "#F2ECE6", "accent": "#110D0E"},
    "gold": {"bg": "#161314", "primary": "#DDA952", "accent": "#EB2D44"},
}


def map_points(
    pts: list[tuple[float, float]],
    cx: float,
    cy: float,
    scale: float,
) -> list[tuple[float, float]]:
    return [((x - cx) * scale + 50.0, (y - cy) * scale + 50.0) for (x, y) in pts]


def render_png(shape_key: str, palette_key: str, size: int, scale: float) -> Image.Image:
    ss = 4 if size <= 256 else 2
    canvas = size * ss
    pal = PALETTES[palette_key]
    img = Image.new("RGB", (canvas, canvas), pal["bg"])
    draw = ImageDraw.Draw(img)
    cx, cy = OPTICAL_CENTERS[shape_key]
    for role, pts in SHAPES[shape_key]:
        mapped = [
            (px / 100.0 * canvas, py / 100.0 * canvas)
            for (px, py) in map_points(pts, cx, cy, scale)
        ]
        draw.polygon(mapped, fill=pal[role])
    return img.resize((size, size), Image.Resampling.LANCZOS)


def render_svg(shape_key: str, palette_key: str, scale: float = 0.80) -> str:
    pal = PALETTES[palette_key]
    cx, cy = OPTICAL_CENTERS[shape_key]
    lines = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">',
        f'  <rect width="100" height="100" fill="{pal["bg"]}"/>',
    ]
    for role, pts in SHAPES[shape_key]:
        mapped = map_points(pts, cx, cy, scale)
        pts_str = " ".join(f"{x:.2f},{y:.2f}" for (x, y) in mapped)
        lines.append(f'  <polygon points="{pts_str}" fill="{pal[role]}"/>')
    lines.append("</svg>")
    return "\n".join(lines) + "\n"


def main() -> None:
    # 1. Root default icons (Monolith H-Crest on Bone, optically centered)
    default_shape = "monolith"
    default_palette = "bone"

    root_svg = render_svg(default_shape, default_palette, scale=0.80)
    (PUBLIC / "heracles-logo.svg").write_text(root_svg, encoding="utf-8")
    (PUBLIC / "favicon.svg").write_text(root_svg, encoding="utf-8")

    # Apple touch icons (balanced 78% scale inside iOS squircle safe zone)
    render_png(default_shape, default_palette, 180, scale=0.78).save(
        PUBLIC / "apple-touch-icon.png", optimize=True
    )
    render_png(default_shape, default_palette, 167, scale=0.78).save(
        PUBLIC / "apple-touch-icon-167x167.png", optimize=True
    )
    render_png(default_shape, default_palette, 152, scale=0.78).save(
        PUBLIC / "apple-touch-icon-152x152.png", optimize=True
    )

    # Standard & maskable PWA icons
    render_png(default_shape, default_palette, 192, scale=0.78).save(
        PUBLIC / "icon-192.png", optimize=True
    )
    render_png(default_shape, default_palette, 512, scale=0.78).save(
        PUBLIC / "icon-512.png", optimize=True
    )
    render_png(default_shape, default_palette, 192, scale=0.68).save(
        PUBLIC / "icon-maskable-192.png", optimize=True
    )
    render_png(default_shape, default_palette, 512, scale=0.68).save(
        PUBLIC / "icon-maskable-512.png", optimize=True
    )

    # Browser favicons
    f16 = render_png(default_shape, default_palette, 16, scale=0.84)
    f32 = render_png(default_shape, default_palette, 32, scale=0.82)
    f48 = render_png(default_shape, default_palette, 48, scale=0.80)
    f16.save(PUBLIC / "favicon-16x16.png", optimize=True)
    f32.save(PUBLIC / "favicon-32x32.png", optimize=True)
    f48.save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    # 2. All 16 selectable crest variants (4 shapes x 4 palettes)
    icons_root = PUBLIC / "icons"
    for shape_key in SHAPES:
        for palette_key in PALETTES:
            out_dir = icons_root / f"{shape_key}-{palette_key}"
            os.makedirs(out_dir, exist_ok=True)
            (out_dir / "favicon.svg").write_text(
                render_svg(shape_key, palette_key, scale=0.80), encoding="utf-8"
            )
            render_png(shape_key, palette_key, 180, scale=0.78).save(
                out_dir / "apple-touch-icon.png", optimize=True
            )
            render_png(shape_key, palette_key, 192, scale=0.78).save(
                out_dir / "icon-192.png", optimize=True
            )
            render_png(shape_key, palette_key, 512, scale=0.78).save(
                out_dir / "icon-512.png", optimize=True
            )
            render_png(shape_key, palette_key, 512, scale=0.68).save(
                out_dir / "icon-maskable-512.png", optimize=True
            )

    # 3. Verify optical pixel centroids on 180x180 apple-touch-icon
    for shape_key in SHAPES:
        ic = Image.open(icons_root / f"{shape_key}-bone" / "apple-touch-icon.png")
        px = ic.load()
        bg = px[0, 0]
        xs, ys = [], []
        for y in range(180):
            for x in range(180):
                if (
                    abs(px[x, y][0] - bg[0])
                    + abs(px[x, y][1] - bg[1])
                    + abs(px[x, y][2] - bg[2])
                    > 30
                ):
                    xs.append(x)
                    ys.append(y)
        print(
            f"{shape_key:10s}: margins=(L={min(xs)}, R={179-max(xs)}, T={min(ys)}, B={179-max(ys)}) "
            f"centroid=({sum(xs)/len(xs):.1f}, {sum(ys)/len(ys):.1f}) target=(89.5, 89.5)"
        )


if __name__ == "__main__":
    main()
