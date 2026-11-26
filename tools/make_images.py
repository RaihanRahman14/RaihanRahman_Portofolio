#!/usr/bin/env python3
"""Optional: rebuild the site's raster images from reference/raihan-profile.jpg.

    pip install pillow        (only needed for this script; the site and generate.py don't use it)
    python tools/make_images.py

Writes public/assets/img/raihan-320.webp, raihan-640.webp, og-image.png (1200x630) and
apple-touch-icon.png (180x180). Re-encoding drops all photo metadata (EXIF/GPS).
Run it only when the photo or the look changes; the outputs are committed.
"""
from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from sitegen.config import ASSETS, ROOT

IMG = ASSETS / "img"
PHOTO = ROOT / "reference" / "raihan-profile.jpg"

BG, PANEL, BORDER = "#0B1020", "#131B36", "#24305A"
FG, DIM, USER, PATH, ACCENT = "#D6DCE8", "#8A96B0", "#F2B866", "#7CC7F2", "#8FD6A6"

BANNER = [
    "██████╗  █████╗ ██╗██╗  ██╗ █████╗ ███╗   ██╗",
    "██╔══██╗██╔══██╗██║██║  ██║██╔══██╗████╗  ██║",
    "██████╔╝███████║██║███████║███████║██╔██╗ ██║",
    "██╔══██╗██╔══██║██║██╔══██║██╔══██║██║╚██╗██║",
    "██║  ██║██║  ██║██║██║  ██║██║  ██║██║ ╚████║",
    "╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝",
    "",
    "██████╗  █████╗ ██╗  ██╗███╗   ███╗ █████╗ ███╗   ██╗",
    "██╔══██╗██╔══██╗██║  ██║████╗ ████║██╔══██╗████╗  ██║",
    "██████╔╝███████║███████║██╔████╔██║███████║██╔██╗ ██║",
    "██╔══██╗██╔══██║██╔══██║██║╚██╔╝██║██╔══██║██║╚██╗██║",
    "██║  ██║██║  ██║██║  ██║██║ ╚═╝ ██║██║  ██║██║ ╚████║",
    "╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝",
]


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    """A monospace font with box-drawing glyphs, from the local system.

    Args:
        size: Font size in pixels.
        bold: Use the bold face.

    Returns:
        The loaded font.

    Raises:
        SystemExit: If no suitable font is installed.
    """
    names = (["JetBrainsMono-Bold.ttf", "JetBrainsMonoNerdFontMono-Bold.ttf", "consolab.ttf"]
             if bold else
             ["JetBrainsMono-Regular.ttf", "JetBrainsMonoNerdFontMono-Regular.ttf", "consola.ttf"])
    folders = (Path("C:/Windows/Fonts"), Path.home() / "AppData/Local/Microsoft/Windows/Fonts",
               Path("/usr/share/fonts/truetype/jetbrains-mono"), Path.home() / "Library/Fonts")
    for name in names:
        for folder in folders:
            if (folder / name).exists():
                return ImageFont.truetype(str(folder / name), size)
    raise SystemExit("No monospace font found; install JetBrains Mono.")


def photos(src: Image.Image) -> None:
    """Write raihan-320.webp and raihan-640.webp.

    Args:
        src: The square source photo.
    """
    for size in (320, 640):
        src.resize((size, size), Image.LANCZOS).save(
            IMG / f"raihan-{size}.webp", "WEBP", quality=82, method=6)


def og_image(src: Image.Image) -> None:
    """Write og-image.png (1200x630 link preview: terminal card, banner and photo).

    Args:
        src: The square source photo.
    """
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im, "RGBA")

    # wallpaper: the same drifting node network as the desktop, frozen
    rnd = random.Random(14)
    nodes = [(rnd.uniform(0, W), rnd.uniform(0, H), rnd.random() < .08) for _ in range(46)]
    for i, (x1, y1, _) in enumerate(nodes):
        for x2, y2, _ in nodes[i + 1:]:
            dist = ((x1 - x2) ** 2 + (y1 - y2) ** 2) ** .5
            if dist < 170:
                alpha = int(255 * (1 - dist / 170) * .8)
                d.line((x1, y1, x2, y2), fill=(36, 48, 90, alpha), width=1)
    for x, y, hot in nodes:
        r = 3 if hot else 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=USER if hot else (124, 199, 242, 140))

    # terminal card
    card = (60, 56, 1140, 574)
    d.rounded_rectangle(card, 18, fill=(14, 20, 40, 240), outline=BORDER, width=2)
    d.rounded_rectangle((card[0], card[1], card[2], card[1] + 44), 18, fill=PANEL)
    d.rectangle((card[0], card[1] + 26, card[2], card[1] + 44), fill=PANEL)
    d.line((card[0], card[1] + 44, card[2], card[1] + 44), fill=BORDER, width=2)
    d.text((card[0] + 22, card[1] + 11), "Terminal — hacker@raihanrahman", font=font(18), fill=DIM)

    x0, y = card[0] + 40, card[1] + 70
    mono = font(22)
    d.text((x0, y), "hacker@raihanrahman", font=mono, fill=USER)
    w = d.textlength("hacker@raihanrahman", font=mono)
    d.text((x0 + w, y), ":", font=mono, fill=FG)
    d.text((x0 + w + d.textlength(":", font=mono), y), "~", font=mono, fill=PATH)
    d.text((x0 + w + d.textlength(":~", font=mono), y), "$ whoami", font=mono, fill=FG)

    y += 50
    bfont = font(15)
    for line in BANNER:
        d.text((x0, y), line, font=bfont, fill=USER)
        y += 17

    y += 22
    d.text((x0, y), "SOC Analyst (L1)", font=font(30, bold=True), fill=FG)
    d.text((x0, y + 44), "Cybersecurity student · BINUS University", font=font(22), fill=DIM)
    d.text((x0, y + 82), "raihanrahman.pages.dev", font=font(22), fill=PATH)

    # photo, rounded
    size = 250
    face = src.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), 28, fill=255)
    px, py = card[2] - size - 50, card[1] + 120
    d.rounded_rectangle((px - 3, py - 3, px + size + 2, py + size + 2), 30, outline=BORDER, width=3)
    im.paste(face, (px, py), mask)
    d.text((px, py + size + 24), "● online", font=font(20), fill=ACCENT)

    im.save(IMG / "og-image.png", optimize=True)


def touch_icon() -> None:
    """Write apple-touch-icon.png (180x180, the RaihanOS logo)."""
    S = 180
    im = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(im)
    k = S / 32
    hexagon = [(16, 4.5), (26, 10.1), (26, 21.9), (16, 27.5), (6, 21.9), (6, 10.1), (16, 4.5)]
    d.line([(x * k, y * k) for x, y in hexagon], fill=USER, width=int(2 * k), joint="curve")
    chevron = [(12, 13), (14.7, 15.7), (12, 18.4)]
    d.line([(x * k, y * k) for x, y in chevron], fill=USER, width=int(2 * k), joint="curve")
    d.line([(17.3 * k, 18.6 * k), (20.7 * k, 18.6 * k)], fill=USER, width=int(2 * k))
    im.save(IMG / "apple-touch-icon.png", optimize=True)


def main() -> None:
    """Rebuild every raster image from the reference photo."""
    IMG.mkdir(parents=True, exist_ok=True)
    src = Image.open(PHOTO).convert("RGB")
    photos(src)
    og_image(src)
    touch_icon()
    print("wrote", ", ".join(p.name for p in sorted(IMG.glob("*.*")) if p.suffix != ".svg"))


if __name__ == "__main__":
    main()
