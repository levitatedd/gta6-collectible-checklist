#!/usr/bin/env python3
"""Derive delivery sizes of the atlasVI brand artwork (#35) with Pillow.

Inputs are Mike's supplied originals and are never edited:
  assets/brand/logo-full.png   1536x1024 transparent hero logo (not shipped as is: 2 MB)
  src/img/brand/icon-512.png   512x512 app icon (shipped unchanged)
favicon.svg and logo-wordmark.svg are shipped unchanged from src/img/brand/.

Run from the repository root:  python3 tools/brand-assets.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'img' / 'brand'
ICON_BG = (0x17, 0x0F, 0x25)  # the icon's own background colour (#170F25 in favicon.svg)


def resized(im, width):
    height = round(im.height * width / im.width)
    return im if width == im.width else im.resize((width, height), Image.LANCZOS)


def main():
    logo = Image.open(ROOT / 'assets' / 'brand' / 'logo-full.png').convert('RGBA')
    for width in (640, 1024, 1536):
        # Lossy WebP keeps the alpha channel exact (alpha_quality 100) and the colour near-lossless.
        resized(logo, width).save(OUT / f'logo-full-{width}.webp', 'WEBP', quality=88, alpha_quality=100, method=6)

    icon = Image.open(OUT / 'icon-512.png').convert('RGBA')
    icon.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-192.png', optimize=True)
    icon.resize((32, 32), Image.LANCZOS).save(OUT / 'favicon-32.png', optimize=True)
    # iOS fills transparent corners with black and rounds the icon itself, so
    # flatten the touch icon onto the artwork's own background colour.
    touch = Image.new('RGBA', icon.size, ICON_BG + (255,))
    touch.alpha_composite(icon)
    touch.convert('RGB').resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon.png', optimize=True)


if __name__ == '__main__':
    main()
