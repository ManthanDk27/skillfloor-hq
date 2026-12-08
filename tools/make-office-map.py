"""Build SkillFloor HQ's office map data (Tiled JSON) for the office art.

The office art (src/renderer/src/assets/office/office-preview3.png, 1672x941, preview 3) is drawn
as ONE picture behind the floor. This script writes the invisible part the engine
needs on a 16 px tile grid: the collision layer, the spawn points (seats, entrance,
errand stands) and the zones. Run it again after moving anything:

    python tools/make-office-map.py

Coordinates below are in tiles of the 35x20 grid (one tile = 1670/35 art px).
"""
import json
import os

W, H, TS = 35, 20, 16
ART_W, ART_H = 1672, 941
K = (W * TS) / ART_W  # art px -> map px

blocked = [[0] * W for _ in range(H)]


def block(x0, y0, x1, y1):
    """Block the tile rectangle x0..x1, y0..y1 (inclusive)."""
    for y in range(max(0, y0), min(H - 1, y1) + 1):
        for x in range(max(0, x0), min(W - 1, x1) + 1):
            blocked[y][x] = 1


def free(x0, y0, x1, y1):
    for y in range(max(0, y0), min(H - 1, y1) + 1):
        for x in range(max(0, x0), min(W - 1, x1) + 1):
            blocked[y][x] = 0


def tile(px, py):
    """Art px -> tile."""
    return int(px * K // TS), int(py * K // TS)


# ── outer walls ───────────────────────────────────────────────────────────────
block(0, 0, W - 1, 0)          # top wall
block(0, 0, 0, H - 1)          # left wall
block(W - 1, 0, W - 1, H - 1)  # right wall
block(0, 17, W - 1, H - 1)     # bottom wall + window strip
free(15, 17, 18, 19)           # the entrance gap

# ── boss office (top left) ────────────────────────────────────────────────────
block(10, 0, 10, 7)            # right wall (door gap at row 8)
block(0, 9, 9, 9)              # bottom wall
block(3, 1, 9, 3)              # bookshelf, trophies, cabinet
block(1, 1, 2, 2)              # plant
block(4, 5, 8, 7)              # boss desk
block(1, 3, 1, 6)              # lamp + window side

# ── reviewer office (left) ────────────────────────────────────────────────────
block(7, 9, 7, 11)             # right wall above the door
block(7, 15, 7, 16)            # right wall below the door (door rows 12-14)
block(1, 10, 1, 12)            # bookshelf
block(2, 12, 5, 14)            # reviewer desk (col 6 stays free: the path down to the visit spot)
block(1, 15, 1, 16)            # plant

# ── meeting room (top middle) ─────────────────────────────────────────────────
block(21, 0, 21, 7)            # right wall
block(11, 7, 14, 7)            # glass wall, left of the door
block(17, 7, 21, 7)            # glass wall, right of the door (door cols 15-16)
block(13, 2, 19, 5)            # table + chairs
block(20, 1, 20, 3)            # whiteboard
block(11, 2, 11, 3)            # plant

# ── alcove between meeting room and break room (Penny's corner) ───────────────
block(27, 0, 27, 8)            # break-room wall
free(27, 6, 27, 7)             # the break-room door (preview 3)
block(22, 1, 22, 2)            # plants
block(26, 1, 26, 2)
block(23, 5, 26, 7)            # Penny's desk (see officeFront.ts); col 22 stays a lane to her chair

# ── break room (top right) ────────────────────────────────────────────────────
block(28, 1, 33, 3)            # counter, coffee machine, fridge, water cooler
block(28, 5, 29, 7)            # café table + chairs
block(28, 9, 33, 9)            # bottom wall (the door is on the left wall)

# ── storage (bottom right) ────────────────────────────────────────────────────
block(28, 9, 28, 16)           # partition
free(28, 14, 28, 15)           # the storage door (preview 3)
block(29, 10, 33, 16)          # shelves and boxes

# ── workstations: 4 columns x 3 rows, as in preview 3 ─────────────────────────
COLS = [585, 779, 973, 1167]
CHAIR = [480, 615, 750]
seats = []
for r, cy in enumerate(CHAIR):
    for c, cx in enumerate(COLS):
        tx, _ = tile(cx, cy)
        _, ty = tile(cx, cy + 58)       # where a seated worker's feet are
        block(tx - 1, ty - 1, tx + 1, ty - 1)  # the desk in front of the seat
        seats.append((f"pc-{r * 4 + c + 1}", tx, ty))

# ── spawn points ──────────────────────────────────────────────────────────────
points = [
    ("desk-ceo", 5, 4),            # the Boss's red armchair
    ("desk-reviewer", 4, 11),      # the Reviewer's chair
    ("desk-penny", 24, 4),         # Penny's chair, behind her desk, facing the room
    ("boss-visit", 6, 8),          # where a called worker stands, in front of the Boss's desk
    ("reviewer-visit", 4, 15),     # where a worker stands to hand work to the Reviewer
    ("warroom-seat", 16, 6),       # kickoff meeting stand-in
    ("entrance", 16, 18),
    ("cafe-seat-1", 30, 6),
    ("cafe-seat-2", 30, 7),
    ("cafe-seat-3", 31, 8),
    ("cafe-seat-4", 32, 8),
    ("cafe-stand-coffee", 31, 4),
    ("cafe-stand-vending", 33, 4),
] + seats

for name, x, y in points:
    if name.startswith(("desk-", "pc-", "warroom-", "entrance")):
        continue
    if blocked[y][x]:
        raise SystemExit(f"spawn point {name} at {x},{y} is on a blocked tile")

zones = [
    ("boardroom", 11, 1, 10, 6),
    ("cafeteria", 28, 1, 6, 8),
    ("boss-office", 1, 1, 9, 8),
    ("reviewer-office", 1, 10, 6, 7),
]

flat = [blocked[y][x] for y in range(H) for x in range(W)]
empty = [0] * (W * H)
tmj = {
    "type": "map", "orientation": "orthogonal", "renderorder": "right-down",
    "width": W, "height": H, "tilewidth": TS, "tileheight": TS, "infinite": False,
    "tilesets": [],
    "layers": [
        {"name": "floor", "type": "tilelayer", "width": W, "height": H, "data": empty},
        {"name": "walls", "type": "tilelayer", "width": W, "height": H, "data": empty},
        {"name": "furniture-below", "type": "tilelayer", "width": W, "height": H, "data": empty},
        {"name": "furniture-above", "type": "tilelayer", "width": W, "height": H, "data": empty},
        {"name": "collision", "type": "tilelayer", "width": W, "height": H, "data": flat},
        {"name": "spawn-points", "type": "objectgroup", "objects": [
            {"name": n, "x": x * TS, "y": y * TS} for n, x, y in points]},
        {"name": "zones", "type": "objectgroup", "objects": [
            {"name": n, "x": x * TS, "y": y * TS, "width": w * TS, "height": h * TS}
            for n, x, y, w, h in zones]},
    ],
}

out = os.path.join(os.path.dirname(__file__), "..", "src", "renderer", "src", "assets", "maps", "office.tmj")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, separators=(",", ":"))

for y in range(H):
    print("".join("#" if blocked[y][x] else "." for x in range(W)))
print("seats:", " ".join(f"{n}@{x},{y}" for n, x, y in seats))
