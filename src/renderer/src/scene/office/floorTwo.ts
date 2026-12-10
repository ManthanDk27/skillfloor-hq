// SkillFloor: Floor 2, a second work hall for workers beyond floor 1's 12 desks.
// It is drawn in the same scene, FLOOR2_X art px to the right of floor 1, and
// the camera shows one floor at a time. Its art is office-floor2.png
// (1672x941, the same scale as floor 1); all numbers here are its art px.

import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import floor2Url from '@/assets/office/office-floor2.png?url';
import { addSigns, type Sign } from './officeFront';
import { CHAIR2, COLS2, FLOOR2_X } from './officeRoutes';

const ART_W = 1672;
const DESK_FEET = 58 - 12; // as floor 1: feet below the chair top

type Pt = { x: number; y: number };
type Pose = { x: number; y: number; z: number };

/** Floor 2's left edge in map px. */
export const floor2X = (mapWidthPx: number): number => FLOOR2_X * (mapWidthPx / ART_W);

/** 1 or 2: the floor a map px x is on. */
export const floorAt = (x: number, mapWidthPx: number): 1 | 2 => (x >= floor2X(mapWidthPx) - 60 * (mapWidthPx / ART_W) ? 2 : 1);

/** Floor 2's worker desks in map px, row by row: where the worker stands
 *  before sliding in (walk) and the seated pose. Workers face their monitor. */
export function floorTwoSeats(mapWidthPx: number): Array<{ walk: Pt; pose: Pose }> {
  const k = mapWidthPx / ART_W;
  return CHAIR2.flatMap((cy) => COLS2.map((cx) => ({
    walk: { x: (FLOOR2_X + cx - 50) * k, y: (cy + 45) * k },
    pose: { x: (FLOOR2_X + cx) * k, y: (cy + DESK_FEET) * k, z: cy * k },
  })));
}

/** Floor 2's Manager and Penny (copies that only sit), seated poses in map px. */
export function floorTwoStaff(mapWidthPx: number): Array<{ name: 'angela' | 'toby'; label: string; pose: Pose }> {
  const k = mapWidthPx / ART_W;
  const at = (x: number, y: number, z: number): Pose => ({ x: (FLOOR2_X + x) * k, y: y * k, z: z * k });
  return [
    { name: 'angela', label: 'Manager', pose: at(225, 213, 137) },
    { name: 'toby', label: 'Penny', pose: at(837, 184, 110) },
  ];
}

const SIGNS: Sign[] = [
  ['MANAGER', 161, 47, 294, 73],
  ['RECEPTION', 764, 43, 910, 68],
  ['BREAK ROOM', 1407, 50, 1540, 76],
  ['ENTRANCE', 750, 901, 854, 935, 0xffe3a6],
];

/** Draw floor 2: its picture, the front pieces that hide seated legs (cut
 *  from the same picture, as on floor 1), and its room signs. */
export async function addFloorTwo(
  layer: Container,
  mapWidthPx: number,
  loadTexture: (url: string) => Promise<Texture>,
): Promise<void> {
  const k = mapWidthPx / ART_W;
  const tex = await loadTexture(floor2Url);
  const bg = new Sprite(tex);
  bg.position.set(FLOOR2_X * k, 0);
  bg.scale.set(k);
  bg.zIndex = -1e9; // under everyone on it
  bg.eventMode = 'none';
  layer.addChild(bg);
  // [x, y, w, h, depth]: a person drawn above `depth` shows behind the piece.
  const pieces: Array<[number, number, number, number, number]> = [
    ...CHAIR2.flatMap((cy) => COLS2.map((cx): [number, number, number, number, number] => [cx - 29, cy - 3, 59, 67, cy + 61])),
    [124, 194, 211, 124, 318],  // the Manager's desk
    [695, 157, 281, 95, 252],   // Penny's reception desk, from the counter's back edge
  ];
  for (const [x, y, w, h, depth] of pieces) {
    const s = new Sprite(new Texture({ source: tex.source, frame: new Rectangle(x, y, w, h) }));
    s.position.set((FLOOR2_X + x) * k, y * k);
    s.scale.set(k);
    s.zIndex = depth * k;
    s.eventMode = 'none';
    layer.addChild(s);
  }
  addSigns(layer, k, SIGNS, FLOOR2_X);
}
