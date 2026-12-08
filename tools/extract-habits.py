"""Cut habit frames for the Boss, Reviewer and Penny from the supplied sheets.

Source: Documents/Pixel Office Project/art/characters/new/
  boss-habits.webp, reviewer-habits.webp: 3 columns x 7 rows of poses.
  penny-token-saver.webp: head-and-shoulders poses beside her walk frames.
White background -> transparent (flood fill from the edge; the art's dark
outlines stop it), trimmed. Writes src/renderer/src/assets/people/habits/
<who>-<habit>.png and habits.json:
  wx, wt  head top centre in the character's first walk frame (walk-sheet px)
  rel     size of one habit px against one walk-sheet px (same head width)
  hx, ht  head top centre in the habit frame; the app lines the two heads up

    python tools/extract-habits.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = os.path.join(os.path.expanduser("~"), "OneDrive", "Documents", "Pixel Office Project",
                   "art", "characters", "new")
ROOT = os.path.join(os.path.dirname(__file__), "..")
PEOPLE = os.path.join(ROOT, "src", "renderer", "src", "assets", "people")
OUT = os.path.join(PEOPLE, "habits")
os.makedirs(OUT, exist_ok=True)
META = json.load(open(os.path.join(PEOPLE, "meta.json")))


def clean(im):
    """White background -> transparent, then trim."""
    a = np.asarray(im.convert("RGBA")).copy()
    light = a[:, :, :3].astype(int).sum(2) > 690
    lab, _ = ndimage.label(light)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    a[np.isin(lab, list(edge)), 3] = 0
    out = Image.fromarray(a)
    return out.crop(out.getbbox())


def head_width(im):
    """Widest row in the top quarter of the figure: the head (hair) width."""
    a = np.asarray(im.convert("RGBA"))[:, :, 3] > 40
    rows, = np.nonzero(a.any(1))
    top = a[rows[0]: rows[0] + max(1, (rows[-1] - rows[0]) // 4)]
    w = [np.nonzero(r)[0] for r in top if r.any()]
    return max(x[-1] - x[0] + 1 for x in w)


def walk_head(key):
    m = META[key]
    sheet = Image.open(os.path.join(PEOPLE, key + ".png")).convert("RGBA")
    return head_width(sheet.crop((0, 0, m["cw"], m["ch"])))


def head_point(im):
    """(x, y) of the head's top centre: the widest run of columns in the top 40%
    (raised hands at the sides are separate runs), and its topmost pixel."""
    a = np.asarray(im.convert("RGBA"))[:, :, 3] > 40
    rows, = np.nonzero(a.any(1))
    band = a[rows[0]: rows[0] + int((rows[-1] - rows[0]) * 0.4) + 1]
    occ = band.sum(0) > 0
    best, start = (0, 0), None
    for x, on in enumerate(list(occ) + [False]):
        if on and start is None:
            start = x
        elif not on and start is not None:
            if x - start > best[1] - best[0]:
                best = (start, x)
            start = None
    x0, x1 = best
    top = int(np.nonzero(a[:, x0:x1].any(1))[0][0])
    return round((x0 + x1) / 2), top


def walk_frame(key):
    m = META[key]
    sheet = Image.open(os.path.join(PEOPLE, key + ".png")).convert("RGBA")
    return sheet.crop((0, 0, m["cw"], m["ch"]))


def grid(cols, rows):
    """Cell boxes for a 3 x 7 pose sheet: column and row spans measured on the sheet."""
    return {(c, r): (x0 - 30, y0 - 4, x1 + 30, y1 + 4)
            for c, (x0, x1) in enumerate(cols) for r, (y0, y1) in enumerate(rows)}


out = {}


def add(who, name, im, ref):
    """Save one habit; rel = its size against the walk sheet (same head width as `ref`'s)."""
    im.save(os.path.join(OUT, f"{who}-{name}.png"))
    hx, ht = head_point(im)
    out[who]["habits"].append({"name": name, "rel": round(float(walk_head(who) / head_width(ref)), 4),
                               "hx": hx, "ht": ht})


def start(who):
    wx, wt = head_point(walk_frame(who))
    out[who] = {"wx": wx, "wt": wt, "habits": []}


# Boss and Reviewer: (column, row) -> habit name. Column 0 row 1 is the plain pose used to match sizes.
POSES = {
    "boss": ("boss-habits.webp", [(475, 563), (701, 831), (945, 1090)], [(11, 140), (156, 291), (305, 434), (465, 589), (604, 718), (732, 866), (879, 1019)], {
        (0, 0): "think", (1, 0): "scratch", (2, 0): "stressed",
        (1, 1): "stretch", (2, 1): "cheer", (1, 2): "coffee", (2, 2): "coffee-smile",
        (1, 4): "sleepy", (2, 4): "sad", (1, 5): "point", (2, 5): "point-angry",
        (1, 6): "watch", (2, 6): "watch-tap"}),
    "reviewer": ("reviewer-habits.webp", [(437, 605), (684, 852), (931, 1099)], [(10, 147), (152, 290), (295, 442), (447, 589), (593, 725), (729, 876), (881, 1018)], {
        (1, 0): "scratch", (2, 0): "stressed", (1, 1): "stretch", (2, 1): "cheer",
        (1, 2): "coffee", (2, 2): "coffee-smile", (1, 4): "sleepy", (2, 4): "sad",
        (0, 5): "stamp", (1, 5): "stamp-done", (2, 5): "approve",
        (0, 6): "read", (1, 6): "read-aha", (2, 6): "read-happy"}),
}
for who, (file, cols, rows, names) in POSES.items():
    sheet = Image.open(os.path.join(SRC, file)).convert("RGB")
    cells = grid(cols, rows)
    plain = clean(sheet.crop(cells[(0, 1)]))
    start(who)
    for cell, name in names.items():
        add(who, name, clean(sheet.crop(cells[cell])), plain)

# Penny: boxes measured on her sheet (head-and-shoulders, drawn larger than her
# walk frames). The desk row (coins, count, piggy) is drawn smaller than the rest.
PENNY = {
    "confused": (976, 12, 1131, 173), "scratch": (1158, 14, 1300, 173), "think": (1337, 10, 1512, 173),
    "sleepy": (985, 187, 1139, 343), "stretch": (1162, 186, 1305, 344), "stretch-out": (1322, 191, 1530, 343),
    "coffee": (986, 354, 1153, 514), "sip": (1168, 354, 1324, 514), "coffee-heart": (1346, 354, 1516, 514),
    "happy": (994, 533, 1123, 693), "glad": (1348, 533, 1477, 694),
    "dizzy": (1153, 699, 1310, 850), "sad": (1333, 699, 1479, 850),
    "coins": (912, 855, 1096, 1020), "count": (1111, 855, 1296, 1021), "piggy": (1310, 853, 1521, 1020),
}
sheet = Image.open(os.path.join(SRC, "penny-token-saver.webp")).convert("RGB")
plain = clean(sheet.crop((981, 695, 1117, 849)))
desk_ref = clean(sheet.crop(PENNY["coins"]))
start("penny")
for name, box in PENNY.items():
    add("penny", name, clean(sheet.crop(box)), desk_ref if name in ("coins", "count", "piggy") else plain)

json.dump(out, open(os.path.join(OUT, "habits.json"), "w"), indent=1)
print({k: len(v["habits"]) for k, v in out.items()})
