#!/usr/bin/env python3
"""PRATICHAR featured/OG image, 1200x630.

Declassified-dossier register, deliberately distinct from NOESIS
(statue on black) and PARISIMAN (typographic cream-on-black):
archival manila paper, typewriter type, redaction bars, a fingerprint
whorl under a surveillance reticle, punched file holes, and a rotated
archival-red stamp. Rendered at 2x with PIL, downsampled.
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 2  # supersample
W, H = 1200 * S, 630 * S

PAPER = (216, 203, 170)
PAPER_D = (196, 180, 142)
INK = (26, 24, 20)
INK_SOFT = (74, 68, 56)
STAMP = (168, 32, 26)
GREEN = (74, 92, 72)

MONO = "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"
MONO_B = "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
DEVA = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size * S)


def paper_base():
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img, "RGBA")
    rng = random.Random(401)
    # tonal blotches
    for _ in range(260):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.uniform(30, 190) * S
        tone = PAPER_D if rng.random() < 0.6 else (228, 216, 188)
        d.ellipse([x - r, y - r, x + r, y + r], fill=tone + (14,))
    img = img.filter(ImageFilter.GaussianBlur(18 * S))
    d = ImageDraw.Draw(img, "RGBA")
    # fibre speckle
    for _ in range(9000):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        c = (150, 132, 96) if rng.random() < 0.5 else (238, 228, 200)
        d.point((x, y), fill=c + (70,))
    # edge darkening
    for i in range(46):
        a = int(70 * (1 - i / 46))
        d.rectangle([i * S, i * S, W - i * S, H - i * S],
                    outline=(120, 100, 66, a // 6), width=S)
    # coffee ring, bottom left, mostly cropped
    cx, cy, r = 60 * S, 640 * S, 120 * S
    for k in range(7):
        d.ellipse([cx - r + k * S, cy - r + k * S, cx + r - k * S, cy + r - k * S],
                  outline=(122, 88, 48, 26), width=2 * S)
    return img


def fingerprint(d, cx, cy, R):
    """Concentric whorl ridges, slightly eccentric, ink on paper."""
    rng = random.Random(17)
    for i in range(26):
        t = i / 25
        r = R * (1 - t * 0.94)
        ox = math.sin(t * 2.4) * 14 * S * t
        oy = -t * 26 * S
        squash = 1.18 - t * 0.1
        pts = []
        for a_deg in range(0, 361, 3):
            a = math.radians(a_deg)
            wob = 1 + 0.028 * math.sin(a * 3 + i * 0.7) + \
                0.018 * math.sin(a * 7 - i)
            x = cx + ox + r * wob * math.cos(a)
            y = cy + oy + r * squash * wob * math.sin(a)
            pts.append((x, y))
        alpha = 150 if i % 2 == 0 else 105
        d.line(pts, fill=INK + (alpha,), width=max(2, int(2.6 * S)))


def reticle(d, cx, cy, R):
    col = STAMP + (215,)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=col, width=3 * S)
    gap, arm = R * 0.72, R * 1.22
    for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        d.line([(cx + dx * gap, cy + dy * gap),
                (cx + dx * arm, cy + dy * arm)], fill=col, width=3 * S)
    d.ellipse([cx - 5 * S, cy - 5 * S, cx + 5 * S, cy + 5 * S], fill=col)


def stamp(text_lines, w_px, h_px, angle):
    """Rotated archival stamp with distressed ink."""
    sw, sh = w_px * S, h_px * S
    st = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(st)
    d.rectangle([4 * S, 4 * S, sw - 5 * S, sh - 5 * S],
                outline=STAMP + (235,), width=5 * S)
    d.rectangle([13 * S, 13 * S, sw - 14 * S, sh - 14 * S],
                outline=STAMP + (180,), width=2 * S)
    f = font(MONO_B, 34)
    y = sh / 2 - len(text_lines) * 24 * S
    for line in text_lines:
        tw = d.textlength(line, font=f)
        d.text(((sw - tw) / 2, y), line, font=f, fill=STAMP + (235,))
        y += 48 * S
    # distress: knock out speckles
    rng = random.Random(9)
    px = st.load()
    for _ in range(2600):
        x, y = rng.randrange(sw), rng.randrange(sh)
        if px[x, y][3] > 0:
            px[x, y] = (0, 0, 0, 0)
    return st.rotate(angle, expand=True, resample=Image.BICUBIC)


def make(path):
    img = paper_base()
    d = ImageDraw.Draw(img, "RGBA")

    # punched file holes, left margin
    for hy in (120, 315, 510):
        x, y, r = 44 * S, hy * S, 17 * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(96, 82, 58, 255))
        d.ellipse([x - r + 3 * S, y - r + 3 * S, x + r - 3 * S, y + r - 3 * S],
                  fill=(70, 58, 40, 255))
        d.arc([x - r, y - r, x + r, y + r], 200, 340,
              fill=(240, 230, 200, 160), width=3 * S)

    # file header strip
    f_small = font(MONO, 19)
    f_small_b = font(MONO_B, 19)
    d.text((96 * S, 42 * S), "FILE NO. 401 / COUNTER-INTELLIGENCE",
           font=f_small_b, fill=INK_SOFT + (255,))
    hdr = "1940-2026 · 45 JURISDICTIONS"
    d.text((W - 56 * S - d.textlength(hdr, font=f_small), 42 * S), hdr,
           font=f_small, fill=INK_SOFT + (255,))
    d.line([(96 * S, 78 * S), (W - 56 * S, 78 * S)],
           fill=INK_SOFT + (200,), width=2 * S)

    # fingerprint + reticle, right
    fcx, fcy = 905 * S, 318 * S
    fingerprint(d, fcx, fcy, 168 * S)
    reticle(d, fcx, fcy - 14 * S, 196 * S)
    cap = "FIG. 1 — THE DETECTED"
    d.text((W - 56 * S - d.textlength(cap, font=f_small), 566 * S), cap,
           font=f_small, fill=INK_SOFT + (255,))

    # Devanagari + wordmark, left
    d.text((98 * S, 116 * S), "प्रतिचर", font=font(DEVA, 54),
           fill=STAMP + (255,))
    title = font(SANS_B, 96)
    d.text((94 * S, 188 * S), "PRATICHAR", font=title, fill=INK + (255,))
    d.line([(98 * S, 312 * S), (640 * S, 312 * S)],
           fill=INK + (255,), width=4 * S)

    # typed case lines with redaction bars
    f_t = font(MONO, 25)
    lines = [
        ("SUBJECT:", "ESPIONAGE CASE LAW,"),
        ("", "MADE CHECKABLE."),
        ("RECORD:", None),   # redaction bar
        ("STATUS:", None),   # redaction bar + partial reveal
    ]
    y = 342
    for label, body in lines:
        if label:
            d.text((98 * S, y * S), label, font=font(MONO_B, 25),
                   fill=INK + (255,))
        if body:
            d.text((252 * S, y * S), body, font=f_t, fill=INK + (255,))
        y += 44
    # redaction bars
    d.rectangle([252 * S, 430 * S, 560 * S, 462 * S], fill=INK + (255,))
    d.rectangle([252 * S, 474 * S, 398 * S, 506 * S], fill=INK + (255,))
    d.text((410 * S, 474 * S), "401 CASES", font=font(MONO_B, 25),
           fill=GREEN + (255,))

    # footer line
    foot = "SURVIVORSHIP BIAS STATED · LEAN 4"
    d.text((98 * S, 566 * S), foot, font=f_small, fill=INK_SOFT + (255,))

    # stamp, overlapping wordmark tail / fingerprint edge
    st = stamp(["DETECTED", "CASES ONLY"], 318, 120, -9)
    img.paste(st, (int(548 * S), int(480 * S)), st)

    img = img.resize((1200, 630), Image.LANCZOS)
    img.save(path)
    print("wrote", path, img.size)


if __name__ == "__main__":
    make("public/og.png")
    make("public/featured.png")
