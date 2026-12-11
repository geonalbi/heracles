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


# Minimalist Greek coin-relief Heracles wearing the Nemean Lion pelt (chiseled profile facing right)
NEMEAN_LION_PATHS: list[tuple[str, list[PathCmd]]] = [
    # 1. Nemean Lion Pelt Hood, Blunt Feline Muzzle, Overhanging Fang & Sweeping Mane
    (
        "primary",
        [
            ("M", 45.8, 33.8),
            ("Q", 55.5, 30.0, 65.5, 31.0),
            ("Q", 68.8, 36.0, 70.4, 40.4),
            ("Q", 73.2, 35.5, 74.5, 30.8),
            ("Q", 80.5, 31.2, 83.2, 28.0),
            ("L", 84.5, 22.8),
            ("L", 82.8, 17.0),
            ("Q", 79.0, 14.2, 72.2, 14.5),
            ("Q", 66.5, 9.8, 55.8, 10.6),
            ("C", 52.4, 5.0, 42.8, 5.4, 41.2, 12.6),
            ("Q", 26.2, 13.5, 17.2, 24.8),
            ("Q", 11.0, 33.5, 12.2, 43.0),
            ("Q", 17.8, 38.2, 22.8, 36.8),
            ("Q", 13.0, 47.8, 11.8, 59.8),
            ("Q", 17.8, 55.5, 22.8, 53.8),
            ("Q", 14.8, 65.8, 17.0, 77.8),
            ("Q", 22.8, 73.8, 27.0, 71.2),
            ("Q", 24.0, 81.2, 28.5, 89.2),
            ("L", 42.8, 89.2),
            ("Q", 40.2, 76.2, 39.2, 65.2),
            ("Q", 38.2, 51.0, 41.0, 40.5),
            ("Q", 42.2, 35.8, 45.8, 33.8),
        ],
    ),
    # 2. Rounded lion ear inner cutout
    (
        "bg",
        [
            ("M", 44.0, 11.8),
            ("Q", 46.8, 8.8, 49.4, 12.0),
            ("Q", 46.8, 14.6, 44.0, 11.8),
        ],
    ),
    # 3. Fierce downward-angled Crimson Lion Eye
    (
        "accent",
        poly_to_cmds([(61.2, 17.6), (73.5, 20.8), (68.5, 25.0), (60.8, 21.6)]),
    ),
    # 4. Sweeping negative-space mane carve
    (
        "bg",
        [
            ("M", 36.8, 20.5),
            ("Q", 27.2, 33.2, 26.5, 49.2),
            ("Q", 26.2, 61.8, 30.6, 71.8),
            ("Q", 30.8, 60.8, 31.8, 49.5),
            ("Q", 33.4, 36.2, 39.8, 24.0),
        ],
    ),
    # 5. Heracles' Solid Coin-Relief Classical Profile with Razor-Chiseled Square Chin & Jawline
    (
        "primary",
        [
            ("M", 47.2, 37.2),
            ("Q", 55.5, 34.0, 64.2, 35.2),
            ("L", 67.6, 39.8),
            ("L", 77.6, 52.8),
            ("L", 76.0, 55.2),
            ("L", 70.8, 55.4),
            ("L", 73.2, 57.6),
            ("L", 71.0, 59.4),
            ("L", 72.8, 61.2),
            ("L", 71.2, 63.2),
            ("L", 74.0, 65.8),
            ("L", 73.2, 73.4),
            ("L", 66.8, 76.2),
            ("L", 48.0, 70.6),
            ("L", 43.2, 63.2),
            ("L", 44.2, 46.2),
            ("Q", 45.2, 40.5, 47.2, 37.2),
        ],
    ),
    # 6. Stern classical brow shadow carve
    (
        "bg",
        poly_to_cmds([(55.2, 42.4), (66.5, 41.6), (67.2, 44.0), (56.2, 44.6)]),
    ),
    # 7. Deep-set resolute warrior eye carve
    (
        "bg",
        poly_to_cmds([(58.4, 46.2), (65.2, 46.0), (63.8, 48.6), (58.8, 48.3)]),
    ),
    # 8. Thick Muscular Warrior Neck carved cleanly beneath the razor jawline
    (
        "primary",
        [
            ("M", 46.0, 73.2),
            ("L", 64.8, 78.8),
            ("L", 67.0, 83.2),
            ("L", 46.0, 83.2),
        ],
    ),
    # 9. Architectural Crimson Warrior Mantle / Collar Base
    (
        "accent",
        [
            ("M", 46.0, 85.2),
            ("L", 68.5, 85.2),
            ("L", 71.2, 89.2),
            ("L", 46.0, 89.2),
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
    "monolith": (47.1, 47.8),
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
