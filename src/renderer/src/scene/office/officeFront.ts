// Preview 3's office extras, drawn over the one office picture:
//  - front pieces (desk chairs, the Boss's desk, the Reviewer's desk), cut from
//    the same art, so a person sitting there shows BEHIND the furniture;
//  - the room name signs on the wall plates already painted in the art.
// All numbers are preview 3's own, in art px (office-preview3.png, 1672x941).

import { Container, Sprite, Text, type Texture } from 'pixi.js';

const fgUrls = import.meta.glob('@/assets/office/fg/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const fgUrl = (name: string): string => {
  const hit = Object.entries(fgUrls).find(([k]) => k.endsWith('/' + name));
  if (!hit) throw new Error('missing office front piece ' + name);
  return hit[1];
};

const ART_W = 1672;
const COLS = [585, 779, 973, 1167];
const CHAIR = [480, 615, 750];

/** [file, x, y, depth] in art px; depth is the art y a person must be above to be hidden. */
const PIECES: Array<[string, number, number, number]> = [
  ...COLS.flatMap((x, c) => CHAIR.map((y, r): [string, number, number, number] =>
    [`chair-${c}-${r}.png`, x - 29, y - 3, y + 61])),
  ['boss-desk.png', 175, 238, 356],
  ['rev-desk.png', 82, 577, 701],
  // Penny faces the room, at her own desk and chair (the user's art, cut by
  // tools/make-office-front.py), in the corner by the meeting-room windows.
  ['penny-chair-new.png', 1103, 121, 0],
  ['penny-desk-back.png', 1056, 160, 346],
];

/** Meeting-room chairs, for workers beyond the 12 desks: three in front of the
 *  table (backs to us, like a desk) and three behind it (facing the room).
 *  `walk` is the floor spot they walk to before sliding into the chair. */
const MEETING: Array<{ x: number; y: number; z: number; face: 'up' | 'down'; walk: { x: number; y: number } }> = [
  ...[700, 775, 850].map((x) => ({ x, y: 296, z: 250, face: 'up' as const, walk: { x, y: 330 } })),
  ...[696, 768, 841].map((x) => ({ x, y: 160, z: 112, face: 'down' as const, walk: { x: x < 760 ? 640 : 900, y: 160 } })),
];

/** The meeting-room seats in map px: where to walk, how to sit, which way to face. */
export function meetingSeats(mapWidthPx: number): Array<{ walk: { x: number; y: number }; pose: { x: number; y: number; z: number }; face: 'up' | 'down' }> {
  const k = mapWidthPx / ART_W;
  return MEETING.map((m) => ({ walk: { x: m.walk.x * k, y: m.walk.y * k }, pose: { x: m.x * k, y: m.y * k, z: m.z * k }, face: m.face }));
}

/** Seated poses in art px (preview 3): feet x/y and draw depth. At a
 *  workstation the body sits 12 px higher than preview 3's spot, so the
 *  shoulders fill the chair back with no gap beside them. */
const DESK_FEET = 58 - 12;
const SEATS: Array<{ x: number; y: number; z: number }> = [
  ...CHAIR.flatMap((cy) => COLS.map((cx) => ({ x: cx, y: cy + DESK_FEET, z: cy }))),
  { x: 269, y: 264, z: 200 },                                              // the Boss, red armchair
  { x: 180, y: 604 - 8, z: 520 },                                          // the Reviewer, hands on the desk
  { x: 1163, y: 224, z: 148 },                                             // Penny, like the Reviewer
  ...MEETING.map((m) => ({ x: m.x, y: m.y, z: m.z })),
];

/** The seated pose (map px) for a seat tile: the nearest preview 3 seat within
 *  two tiles (the map's seat tiles are where people walk to, not exact). */
export function seatPoseAt(
  tile: { x: number; y: number },
  mapWidthPx: number,
  tileSize: number,
): { x: number; y: number; z: number } | undefined {
  const k = mapWidthPx / ART_W;
  const cx = (tile.x + 0.5) * tileSize, cy = (tile.y + 0.5) * tileSize;
  let best: (typeof SEATS)[number] | undefined, bestD = 2 * tileSize;
  for (const s of SEATS) {
    const d = Math.hypot(s.x * k - cx, s.y * k - cy);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best && { x: best.x * k, y: best.y * k, z: best.z * k };
}

/** Room signs: [text, x0, y0, x1, y1] (preview 3 plates.json, plus its entrance mat). */
const SIGNS: Array<[string, number, number, number, number, number?]> = [
  ['MEETING ROOM', 687, 38, 851, 72],
  ['BOSS OFFICE', 197, 42, 334, 68],
  ['BREAK ROOM', 1404, 45, 1553, 79],
  ['MANAGER', 144, 456, 248, 482],
  ['STORAGE', 1476, 493, 1585, 519],
  ['ENTRANCE', 750, 901, 854, 935, 0xffe3a6],
];

/** SkillFloor: floor texts drawn at a fixed size (room signs, Penny's board).
 *  The floor re-renders each one at its real on-screen size whenever the zoom
 *  changes (sharpenFloorTexts), so they stay crisp instead of being squeezed
 *  down from a big texture. */
export const floorTexts = new Set<Text>();
export function sharpenFloorTexts(rendererResolution: number): void {
  for (const t of floorTexts) {
    if (t.destroyed) { floorTexts.delete(t); continue; }
    const m = t.worldTransform;
    const onScreen = Math.hypot(m.a, m.b) * rendererResolution;
    const want = Math.max(1, Math.round(onScreen * 4) / 4);
    if (Math.abs(t.resolution - want) > 0.01) t.resolution = want;
  }
}

/** Sits above every avatar (zIndex = world y) and below name tags. */
const SIGN_Z = 9000;

export async function addOfficeFront(
  layer: Container,
  mapWidthPx: number,
  loadTexture: (url: string) => Promise<Texture>,
): Promise<void> {
  const k = mapWidthPx / ART_W;
  const textures = await Promise.all(PIECES.map(([f]) => loadTexture(fgUrl(f))));
  PIECES.forEach(([, x, y, depth], i) => {
    const s = new Sprite(textures[i]);
    s.position.set(x * k, y * k);
    s.scale.set(k);
    s.zIndex = depth * k;
    s.eventMode = 'none';
    layer.addChild(s);
  });
  for (const [label, x0, y0, x1, y1, fill] of SIGNS) {
    const t = new Text({
      text: label,
      resolution: 6,
      style: {
        fontFamily: 'Inter, "Segoe UI", sans-serif',
        fontWeight: '800',
        fontSize: 21 * k,
        letterSpacing: 0.6 * k,
        fill: fill ?? 0xf4e7c8,
        dropShadow: { color: 0x000000, alpha: 0.4, distance: 2 * k, angle: Math.PI / 2, blur: 0 },
      },
    });
    t.anchor.set(0.5);
    // Fit inside the brown plate, with a margin on every side.
    const fit = Math.min(1, ((x1 - x0) * 0.8 * k) / t.width, ((y1 - y0) * 0.6 * k) / t.height);
    t.scale.set(fit);
    t.position.set(((x0 + x1) / 2) * k, ((y0 + y1) / 2) * k);
    t.zIndex = SIGN_Z;
    t.eventMode = 'none';
    t.roundPixels = true;
    layer.addChild(t);
    floorTexts.add(t);
  }
}

/** Doors (art px): the gap picture fades in and the panel folds open while
 *  someone stands within 75 art px of the doorway centre — as in preview 3. */
const DOORS: [id: string, x: number, y: number, cx: number, cy: number][] = [
  ['boss', 448, 298, 470, 356],
  ['rev', 314, 538, 338, 600],
];
const DOOR_REACH = 75;

/** Add the doors; returns a per-frame update taking everyone's feet (map px). */
export async function addOfficeDoors(
  layer: Container,
  mapWidthPx: number,
  loadTexture: (url: string) => Promise<Texture>,
): Promise<(dt: number, feet: { x: number; y: number }[]) => void> {
  const k = mapWidthPx / ART_W;
  const doors = await Promise.all(DOORS.map(async ([id, x, y, cx, cy]) => {
    const [gapTex, panelTex] = await Promise.all([
      loadTexture(fgUrl(`door-${id}-gap.png`)), loadTexture(fgUrl(`door-${id}-panel.png`)),
    ]);
    const gap = new Sprite(gapTex);
    gap.position.set(x * k, y * k); gap.scale.set(k); gap.zIndex = 1; gap.alpha = 0; gap.eventMode = 'none';
    const panel = new Sprite(panelTex);
    // Fold from the right edge, 60% down (preview 3's transform-origin).
    panel.anchor.set(1, 0.6);
    panel.position.set((x + panelTex.width) * k, (y + panelTex.height * 0.6) * k);
    panel.scale.set(k); panel.zIndex = 2; panel.eventMode = 'none';
    layer.addChild(gap, panel);
    return { gap, panel, cx: cx * k, cy: cy * k, open: 0, closeDelay: 0 };
  }));
  const reach = DOOR_REACH * k;
  return (dt, feet) => {
    for (const d of doors) {
      const near = feet.some((f) => Math.hypot(f.x - d.cx, f.y - d.cy) < reach);
      if (near) d.closeDelay = 0.22; else d.closeDelay = Math.max(0, d.closeDelay - dt);
      const want = near || d.closeDelay > 0 ? 1 : 0;
      d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt / 0.28);
      const e = 1 - Math.pow(1 - d.open, 2); // ease-out
      d.panel.scale.x = k * (1 - 0.8 * e);
      d.gap.alpha = Math.min(1, d.open * 2.3);
    }
  };
}
