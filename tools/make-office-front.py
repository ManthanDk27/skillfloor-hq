"""Cut Penny's desk and chair out of the preview 3 office art.

Penny faces the room, so she gets a front-facing desk like the Reviewer's:
the Reviewer's desk and chair, copied from the same picture, with the floor
around them made transparent (the art's dark outlines stop the fill).

    python tools/make-office-front.py
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), "..")
ART = os.path.join(ROOT, "preview3", "office.png")
OUT = os.path.join(ROOT, "src", "renderer", "src", "assets", "office", "fg")


def cut(box, name):
    im = Image.open(ART).convert("RGBA").crop(box)
    a = np.asarray(im).copy()
    dark = a[:, :, :3].astype(int).sum(2) < 200
    lab, _ = ndimage.label(~dark)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    a[np.isin(lab, list(edge)), 3] = 0
    Image.fromarray(a).save(os.path.join(OUT, name))
    print(name, im.size)


# Penny's own desk and chair: the art the user made for her
# (art/office/penny-desk-chair.webp), white background cut away, scaled to the
# office (one scale for both, so they stay in proportion).
PENNY_ART = os.path.join(os.path.expanduser("~"), "OneDrive", "Documents", "Pixel Office Project",
                         "art", "office", "penny-desk-chair.webp")
PENNY_SCALE = 0.264  # the desk comes out ~210 art px wide, like the Reviewer's


def cut_white(box, name, art=None, scale=None):
    im = Image.open(art or PENNY_ART).convert("RGBA").crop(box)
    a = np.asarray(im).copy()
    light = a[:, :, :3].astype(int).sum(2) > 700
    lab, _ = ndimage.label(light)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    a[np.isin(lab, list(edge)), 3] = 0
    out = Image.fromarray(a)
    k = scale or PENNY_SCALE
    out = out.resize((round(out.width * k), round(out.height * k)), Image.LANCZOS)
    out.save(os.path.join(OUT, name))
    print(name, out.size)


# The desk is seen from the visitor's side: its plain back panel faces the room
# (the drawers face Penny). Third desk of art/office/penny-desk-chair-views.webp.
VIEWS = PENNY_ART.replace("penny-desk-chair.webp", "penny-desk-chair-views.webp")
cut_white((790, 71, 1201, 435), "penny-desk-back.png", VIEWS, 0.52)
cut_white((1143, 120, 1601, 797), "penny-chair-new.png")
