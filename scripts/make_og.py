#!/usr/bin/env python3
"""PRATICHAR featured/OG image: cream serif on black, 1200x630.

Same editorial recipe as NOESIS / PARISIMAN (scripts/make_og.py there):
hairline frame, Devanagari in red, letterspaced wordmark, red rule,
stacked brief line. Fonts: Noto Serif Display / Noto Serif /
Noto Serif Devanagari (system fonts).
"""
from PIL import Image, ImageDraw, ImageFont

SERIF = "/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf"
SERIF_D = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Regular.ttf"
DEVA = "/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Regular.ttf"
CREAM = (244, 241, 234)
DIM = (154, 149, 138)
RED = (224, 122, 95)


def tracked(draw, xy, text, font, fill, tracking):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking
    return x - tracking


def tracked_width(draw, text, font, tracking):
    return sum(draw.textlength(c, font=font) for c in text) + \
        tracking * (len(text) - 1)


def make(path, w=1200, h=630):
    img = Image.new("RGB", (w, h), (0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([28, 28, w - 29, h - 29], outline=(60, 58, 54), width=1)
    deva = ImageFont.truetype(DEVA, 48)
    title = ImageFont.truetype(SERIF_D, 112)
    small = ImageFont.truetype(SERIF, 29)
    t = "प्रतिचर"
    d.text(((w - d.textlength(t, font=deva)) / 2, 84), t, font=deva, fill=RED)
    tw = tracked_width(d, "PRATICHAR", title, 22)
    tracked(d, ((w - tw) / 2, 164), "PRATICHAR", title, CREAM, 22)
    d.line([(w / 2 - 90, 336), (w / 2 + 90, 336)], fill=RED, width=2)
    y = 380
    for text in ["ESPIONAGE CASE LAW", "MADE CHECKABLE",
                 "DETECTED CASES ONLY"]:
        fill = RED if text == "DETECTED CASES ONLY" else DIM
        tw = tracked_width(d, text, small, 10)
        tracked(d, ((w - tw) / 2, y), text, small, fill, 10)
        y += 50
    img.save(path)
    print("wrote", path, img.size)


if __name__ == "__main__":
    make("public/og.png")
    make("public/featured.png")
    make("og.png")
    make("featured.png")
