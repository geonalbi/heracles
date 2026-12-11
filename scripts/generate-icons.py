#!/usr/bin/env python3
"""Generate optically centered HERACLES brand crest SVGs, PNGs, and ICOs.

Produces:
  - Root default icons in public/ (optically centered Heracles & Nemean Lion on Bone)
  - All 16 selectable crest variants (4 shapes x 4 palettes) in public/icons/<shape>-<palette>/
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

PathCmd = tuple


def sample_path(cmds: list[PathCmd], steps: int = 24) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    cur = (0.0, 0.0)
    for cmd in cmds:
        op = cmd[0]
        if op in ("M", "L"):
            cur = (float(cmd[1]), float(cmd[2]))
            pts.append(cur)
        elif op == "Q":
            _, cx, cy, x, y = cmd
            x0, y0 = cur
            for i in range(1, steps + 1):
                t = i / steps
                u = 1.0 - t
                px = u * u * x0 + 2 * u * t * cx + t * t * x
                py = u * u * y0 + 2 * u * t * cy + t * t * y
                pts.append((px, py))
            cur = (float(x), float(y))
        elif op == "C":
            _, c1x, c1y, c2x, c2y, x, y = cmd
            x0, y0 = cur
            for i in range(1, steps + 1):
                t = i / steps
                u = 1.0 - t
                px = (u**3) * x0 + 3 * (u**2) * t * c1x + 3 * u * (t**2) * c2x + (t**3) * x
                py = (u**3) * y0 + 3 * (u**2) * t * c1y + 3 * u * (t**2) * c2y + (t**3) * y
                pts.append((px, py))
            cur = (float(x), float(y))
    return pts


def cmds_to_svg_d(
    cmds: list[PathCmd], cx: float, cy: float, scale: float
) -> str:
    def tx(x: float) -> float:
        return (x - cx) * scale + 50.0

    def ty(y: float) -> float:
        return (y - cy) * scale + 50.0

    parts: list[str] = []
    for cmd in cmds:
        op = cmd[0]
        if op in ("M", "L"):
            parts.append(f"{op}{tx(cmd[1]):.2f} {ty(cmd[2]):.2f}")
        elif op == "Q":
            parts.append(
                f"Q{tx(cmd[1]):.2f} {ty(cmd[2]):.2f} {tx(cmd[3]):.2f} {ty(cmd[4]):.2f}"
            )
        elif op == "C":
            parts.append(
                f"C{tx(cmd[1]):.2f} {ty(cmd[2]):.2f} {tx(cmd[3]):.2f} {ty(cmd[4]):.2f} {tx(cmd[5]):.2f} {ty(cmd[6]):.2f}"
            )
    parts.append("Z")
    return " ".join(parts)


def poly_to_cmds(pts: list[tuple[float, float]]) -> list[PathCmd]:
    return [("M", pts[0][0], pts[0][1])] + [("L", x, y) for (x, y) in pts[1:]]


# Minimalist Greek coin-style Heracles wearing the Nemean Lion pelt (side profile facing right)
NEMEAN_LION_PATHS: list[tuple[str, list[PathCmd]]] = [
    # 1. Nemean Lion Scalp, Blunt Feline Muzzle, Overhanging Fang & Sweeping Layered Mane
    (
        "primary",
        [
            ("M", 47, 35.5),
            ("L", 65, 32),
            ("L", 70, 40.5),
            ("L", 74.5, 33),
            ("L", 84, 33),
            ("Q", 88, 32, 88, 26),
            ("L", 87, 19.5),
            ("Q", 85, 15.5, 78, 15.5),
            ("L", 68, 15),
            ("Q", 62, 10, 52, 10),
            ("C", 48.5, 5.5, 39.5, 6, 38.5, 13.5),
            ("Q", 27, 15, 19, 24),
            ("Q", 12.5, 32, 11, 41),
            ("L", 19, 37),
            ("Q", 11.5, 48, 11, 59),
            ("L", 19.5, 54.5),
            ("Q", 13, 66.5, 15.5, 77),
            ("L", 25, 72.5),
            ("Q", 23.5, 82, 29, 89),
            ("L", 44, 89),
            ("Q", 44.5, 78, 42.5, 71),
            ("Q", 38.5, 57, 40, 44.5),
            ("Q", 41.5, 37.5, 47, 35.5),
        ],
    ),
    # 2. Rounded lion ear inner cutout
    (
        "bg",
        [
            ("M", 41.5, 12),
            ("Q", 44.5, 9.2, 47.2, 12.4),
            ("Q", 44.5, 15, 41.5, 12),
        ],
    ),
    # 3. Fierce Crimson Lion Eye
    (
        "accent",
        poly_to_cmds([(62, 19.5), (74, 20.5), (69.5, 26.2), (61, 24.5)]),
    ),
    # 4. Flowing negative-space mane carve
    (
        "bg",
        [
            ("M", 35, 22),
            ("Q", 27, 34, 26, 48),
            ("Q", 25.5, 58, 29, 67),
            ("Q", 29.5, 57, 30.5, 47),
            ("Q", 32, 35, 38, 25),
        ],
    ),
    # 5. Heracles' Straight Classical Greek Brow & Nose
    (
        "primary",
        [
            ("M", 54.5, 41.5),
            ("L", 68, 40.5),
            ("L", 75.5, 53.5),
            ("Q", 76, 55.5, 72.5, 56),
            ("L", 67, 55.5),
            ("L", 67, 52.5),
            ("L", 71, 52.5),
            ("L", 65.2, 43.8),
            ("L", 54.5, 44.5),
        ],
    ),
    # 6. Heracles' resolute gaze
    (
        "primary",
        poly_to_cmds([(56.5, 46.8), (64.5, 46.3), (63.5, 49.6), (57, 49.2)]),
    ),
    # 7. Heracles' Sculpted Greek Beard
    (
        "primary",
        [
            ("M", 44, 54.5),
            ("Q", 51.5, 58.2, 62.5, 58.2),
            ("L", 72.5, 58.8),
            ("L", 70, 62.2),
            ("L", 64.5, 62.2),
            ("L", 71, 64.5),
            ("Q", 71, 73.5, 64, 78.5),
            ("Q", 55, 81.5, 47, 76.5),
            ("Q", 43, 68.5, 44, 54.5),
        ],
    ),
    # 8. Crimson Lion-Pelt Knotted Throat Collar
    (
        "accent",
        [
            ("M", 47, 81.5),
            ("Q", 57, 84, 67, 81),
            ("L", 73, 89),
            ("L", 47, 89),
        ],
    ),
]

SHAPES: dict[str, list[tuple[str, list[PathCmd]]]] = {
    "monolith": NEMEAN_LION_PATHS,
    "spartan": [
        ("accent", poly_to_cmds([(31, 25), (38, 11), (62, 11), (69, 25)])),
        (
            "primary",
            poly_to_cmds(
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
                ]
            ),
        ),
        (
            "primary",
            poly_to_cmds(
                [(18, 50), (34, 50), (41.5, 57.5), (41.5, 89), (27.5, 89), (18, 76)]
            ),
        ),
        (
            "primary",
            poly_to_cmds(
                [(82, 50), (66, 50), (58.5, 57.5), (58.5, 89), (72.5, 89), (82, 76)]
            ),
        ),
    ],
    "barbell": [
        ("accent", poly_to_cmds([(10, 45), (16, 45), (16, 55), (10, 55)])),
        ("primary", poly_to_cmds([(18, 28), (24, 22), (28, 22), (28, 78), (24, 78), (18, 72)])),
        ("primary", poly_to_cmds([(32, 17), (38, 11), (43, 11), (43, 89), (38, 89), (32, 83)])),
        ("accent", poly_to_cmds([(43, 44), (57, 44), (57, 56), (43, 56)])),
        ("primary", poly_to_cmds([(57, 11), (62, 11), (68, 17), (68, 83), (62, 89), (57, 89)])),
        ("primary", poly_to_cmds([(72, 22), (76, 22), (82, 28), (82, 72), (76, 78), (72, 78)])),
        ("accent", poly_to_cmds([(84, 45), (90, 45), (90, 55), (84, 55)])),
    ],
    "temple": [
        ("primary", poly_to_cmds([(12, 34), (50, 11), (88, 34), (88, 40), (12, 40)])),
        ("accent", poly_to_cmds([(36, 35), (50, 24), (64, 35)])),
        ("primary", poly_to_cmds([(19, 45), (33, 45), (33, 75), (19, 75)])),
        ("primary", poly_to_cmds([(43, 45), (57, 45), (57, 75), (43, 75)])),
        ("primary", poly_to_cmds([(67, 45), (81, 45), (81, 75), (67, 75)])),
        ("primary", poly_to_cmds([(15, 79), (85, 79), (85, 83.5), (15, 83.5)])),
        ("primary", poly_to_cmds([(11, 85.5), (89, 85.5), (89, 90), (11, 90)])),
    ],
}

# Tuned optical centers so every emblem sits dead-center inside iOS squircles
OPTICAL_CENTERS: dict[str, tuple[float, float]] = {
    "monolith": (46.2, 48.0),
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


def render_png(shape_key: str, palette_key: str, size: int, scale: float) -> Image.Image:
    ss = 4 if size <= 256 else 2
    canvas = size * ss
    pal = PALETTES[palette_key]
    img = Image.new("RGB", (canvas, canvas), pal["bg"])
    draw = ImageDraw.Draw(img)
    cx, cy = OPTICAL_CENTERS[shape_key]
    for role, cmds in SHAPES[shape_key]:
        pts = sample_path(cmds)
        mapped = [
            (
                ((x - cx) * scale + 50.0) / 100.0 * canvas,
                ((y - cy) * scale + 50.0) / 100.0 * canvas,
            )
            for (x, y) in pts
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
    for role, cmds in SHAPES[shape_key]:
        d = cmds_to_svg_d(cmds, cx, cy, scale)
        lines.append(f'  <path d="{d}" fill="{pal[role]}"/>')
    lines.append("</svg>")
    return "\n".join(lines) + "\n"


def main() -> None:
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

    # All 16 selectable crest variants (4 shapes x 4 palettes)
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

    # Verify optical pixel centroids on 180x180 apple-touch-icon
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
