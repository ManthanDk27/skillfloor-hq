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
];

/** Room signs: [text, x0, y0, x1, y1] (preview 3 plates.json, plus its entrance mat). */
const SIGNS: Array<[string, number, number, number, number, number?]> = [
  ['MEETING ROOM', 687, 38, 851, 72],
  ['BOSS OFFICE', 197, 42, 334, 68],
  ['BREAK ROOM', 1404, 45, 1553, 79],
  ['REVIEWER', 144, 456, 248, 482],
  ['STORAGE', 1476, 493, 1585, 519],
  ['ENTRANCE', 750, 901, 854, 935, 0xffe3a6],
];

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
        fontFamily: 'monospace',
        fontWeight: 'bold',
        fontSize: 21 * k,
        letterSpacing: 1.5 * k,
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
    layer.addChild(t);
  }
}
