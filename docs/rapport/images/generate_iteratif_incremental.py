"""
Generate iteratif-incremental.png — pixel-precise clock layout (1200 x 700).
Requires: pip install pillow
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent / "iteratif-incremental.png"
W, H = 1200, 700
CX, CY = W // 2, H // 2

BOX_W, BOX_H = 180, 70
R_RING = 238
R_CENTER = 90
R_ARROW = R_RING + 48

C = {
    "center_fill": "#E6F1FB",
    "center_border": "#185FA5",
    "center_text": "#0D3B66",
    "blue": "#185FA5",
    "teal": "#1D9E75",
    "amber": "#BA7517",
    "coral": "#D85A30",
    "purple": "#7F77DD",
    "gray": "#888888",
    "incr_fill": "#EEEEEE",
    "incr_border": "#999999",
    "caption": "#555555",
    "border": "#333333",
}

PHASES = [
    (0, "Analyse", "Besoins & conception", C["blue"]),
    (3, "Implémentation", "Développement code", C["teal"]),
    (5, "Tests", "Validation & fumée", C["amber"]),
    (7, "Évaluation", "Retours encadrants", C["coral"]),
    (9, "Planification", "Phases & priorités", C["purple"]),
]

# (hour_from, hour_to) — clockwise along ring
BLUE_ARCS = [(0, 3), (3, 5)]
RED_ARCS = [(5, 7), (7, 9), (9, 12)]


def clock_xy(hour: float, radius: float, cx=CX, cy=CY):
    """hour on 12h clock; 0=12 o'clock, clockwise."""
    deg = hour * 30
    a = math.radians(deg)
    return cx + radius * math.sin(a), cy - radius * math.cos(a)


def try_font(size: int, bold: bool = False):
    for name in ("arialbd.ttf" if bold else "arial.ttf", "segoeui.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def rounded_rect(draw, xy, fill, outline, radius=12, width=2):
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def draw_phase(draw, cx, cy, title, subtitle, fill):
    x0, y0 = int(cx - BOX_W / 2), int(cy - BOX_H / 2)
    x1, y1 = x0 + BOX_W, y0 + BOX_H
    rounded_rect(draw, (x0, y0, x1, y1), fill, C["border"])
    draw.text((cx, cy - 11), title, fill="white", font=try_font(17, True), anchor="mm")
    draw.text((cx, cy + 13), subtitle, fill="#F5F5F5", font=try_font(12), anchor="mm")
    return x0, y0, x1, y1


def arrowhead(draw, x, y, angle_rad, color, size=16):
    left = (x - size * math.cos(angle_rad - 0.45), y - size * math.sin(angle_rad - 0.45))
    right = (x - size * math.cos(angle_rad + 0.45), y - size * math.sin(angle_rad + 0.45))
    draw.polygon([(x, y), left, right], fill=color)


def draw_ring_arc(draw, h_from, h_to, color, width=7, inset_deg=13):
    """Short clockwise arc on the ring (clock degrees: 0=12h)."""
    d0 = h_from * 30 + inset_deg
    d1 = h_to * 30 - inset_deg
    if h_to == 12:
        d1 = 360 - inset_deg
    if d1 <= d0:
        d1 += 360
    span = d1 - d0
    n = max(24, int(span / 4))
    pts = []
    for i in range(n + 1):
        d = d0 + span * i / n
        rad = math.radians(d)
        pts.append((CX + R_ARROW * math.sin(rad), CY - R_ARROW * math.cos(rad)))
    draw.line(pts, fill=color, width=width, joint="curve")
    if len(pts) >= 2:
        x0, y0 = pts[-2]
        x1, y1 = pts[-1]
        ang = math.atan2(y1 - y0, x1 - x0)
        arrowhead(draw, x1, y1, ang, color, size=18)


def dashed_line(draw, p1, p2, color, width=2, dash=10, gap=7):
    x1, y1 = p1
    x2, y2 = p2
    length = math.hypot(x2 - x1, y2 - y1)
    if length < 1:
        return
    dx, dy = (x2 - x1) / length, (y2 - y1) / length
    pos = 0
    draw_on = True
    while pos < length:
        seg = min(dash if draw_on else gap, length - pos)
        if draw_on:
            sx, sy = x1 + dx * pos, y1 + dy * pos
            ex, ey = x1 + dx * (pos + seg), y1 + dy * (pos + seg)
            draw.line([(sx, sy), (ex, ey)], fill=color, width=width)
        pos += seg
        draw_on = not draw_on


def main():
    img = Image.new("RGB", (W, H), "white")
    draw = ImageDraw.Draw(img)

    # Center circle (behind boxes)
    draw.ellipse(
        (CX - R_CENTER, CY - R_CENTER, CX + R_CENTER, CY + R_CENTER),
        fill=C["center_fill"],
        outline=C["center_border"],
        width=4,
    )

    # Ring arrows (behind boxes)
    for seg in BLUE_ARCS:
        draw_ring_arc(draw, seg[0], seg[1], C["blue"])
    for seg in RED_ARCS:
        draw_ring_arc(draw, seg[0], seg[1], C["coral"])

    centers = {}
    for hour, title, sub, col in PHASES:
        x, y = clock_xy(hour, R_RING)
        draw_phase(draw, x, y, title, sub, col)
        centers[title] = (x, y)

    draw.text((CX, CY), "Processus\nItératif", fill=C["center_text"], font=try_font(22, True), anchor="mm", align="center")

    # Planification (9h) → center (dashed)
    px, py = centers["Planification"]
    dashed_line(draw, (px + BOX_W // 2 + 2, py), (CX - R_CENTER - 2, CY), C["gray"])

    # Incrément livré
    bx, by, ibw, ibh = 36, 518, 252, 98
    rounded_rect(draw, (bx, by, bx + ibw, by + ibh), C["incr_fill"], C["incr_border"])
    draw.text((bx + ibw // 2, by + 30), "Incrément livré", fill="#333333", font=try_font(16, True), anchor="mm")
    draw.text((bx + ibw // 2, by + 62), "Version fonctionnelle", fill="#555555", font=try_font(13), anchor="mm")

    ex, ey = centers["Évaluation"]
    dashed_line(draw, (bx + ibw, by + ibh // 2), (ex - BOX_W // 2, ey), C["gray"])

    cap = (
        "Chaque itération réutilise le cycle des quatre phases ; le découpage en trois livraisons "
        "regroupe les mois 3–4."
    )
    draw.text((CX, H - 26), cap, fill=C["caption"], font=try_font(13), anchor="mm")

    img.save(OUT, "PNG")
    print(f"Wrote {OUT} ({W}x{H})")


if __name__ == "__main__":
    main()
