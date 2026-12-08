import { ImageSource, Rectangle, Texture } from 'pixi.js';
import type { BuiltinCharacterName } from './castRoster';
import meta from '@/assets/people/meta.json';

// SkillFloor HQ's team art: one sprite sheet per built-in character, cut by
// tools/extract-sprites.py into a 4x4 grid (rows: down, up, left, right; four
// walk frames each). Characters without a sheet keep the procedural look.

import habitData from '@/assets/people/habits/habits.json';
import bossUrl from '@/assets/people/boss.png?url';
import reviewerUrl from '@/assets/people/reviewer.png?url';
import pennyUrl from '@/assets/people/penny.png?url';
import qaUrl from '@/assets/people/qa.png?url';
import researcherUrl from '@/assets/people/researcher.png?url';
import reactUrl from '@/assets/people/w1.png?url';
import tailwindUrl from '@/assets/people/w2.png?url';
import frontendUrl from '@/assets/people/w3.png?url';
import githubUrl from '@/assets/people/w4.png?url';
import figmaUrl from '@/assets/people/figma.png?url';
import docsUrl from '@/assets/people/docs.png?url';
import supabaseUrl from '@/assets/people/supabase.png?url';
import pythonUrl from '@/assets/people/python.png?url';
import javaUrl from '@/assets/people/java.png?url';
import cppUrl from '@/assets/people/cpp.png?url';
import javascriptUrl from '@/assets/people/javascript.png?url';

type MetaKey = keyof typeof meta;

/** Built-in character → its sheet (url + the meta.json key holding frame sizes). */
const SHEETS: Partial<Record<BuiltinCharacterName, { url: string; key: MetaKey }>> = {
  michael: { url: bossUrl, key: 'boss' },
  angela: { url: reviewerUrl, key: 'reviewer' },
  toby: { url: pennyUrl, key: 'penny' },
  kelly: { url: qaUrl, key: 'qa' },
  ryan: { url: researcherUrl, key: 'researcher' },
  jim: { url: reactUrl, key: 'w1' },
  pam: { url: tailwindUrl, key: 'w2' },
  dwight: { url: frontendUrl, key: 'w3' },
  kevin: { url: githubUrl, key: 'w4' },
  oscar: { url: figmaUrl, key: 'figma' },
  stanley: { url: docsUrl, key: 'docs' },
  phyllis: { url: supabaseUrl, key: 'supabase' },
  andy: { url: pythonUrl, key: 'python' },
  creed: { url: javaUrl, key: 'java' },
  meredith: { url: cppUrl, key: 'cpp' },
  javascript: { url: javascriptUrl, key: 'javascript' },
};

/** Height of a standing character on the floor, in map px (16 px tiles). */
const FLOOR_HEIGHT = 30;

/** Sheet rows, top to bottom. */
const ROW = { down: 0, up: 1, left: 2, right: 3 } as const;

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string): Promise<HTMLImageElement> {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('failed to load team sheet'));
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

export function hasTeamSheet(name: string): boolean {
  return name in SHEETS;
}

const frameCache = new Map<string, Texture[][]>();

/** Floor frames for a built-in with a sheet, in the engine's layout: rows
 *  [down, up, right] (left is the right row mirrored), seven frames per row.
 *  The textures are sized in map px (≈16×30) so the engine's crop and anchor
 *  maths stays as it was for the procedural cast. */
export async function getTeamFrames(name: string): Promise<Texture[][] | null> {
  const sheet = SHEETS[name as BuiltinCharacterName];
  if (!sheet) return null;
  const cached = frameCache.get(name);
  if (cached) return cached;
  const { cw, ch } = meta[sheet.key];
  const img = await loadImage(sheet.url);
  const resolution = ch / FLOOR_HEIGHT;
  const source = new ImageSource({ resource: img, resolution, scaleMode: 'linear' });
  const fw = cw / resolution;
  const fh = ch / resolution;
  const row = (r: number): Texture[] => {
    const f = [0, 1, 2, 3].map(
      (c) => new Texture({ source, frame: new Rectangle(c * fw, r * fh, fw, fh) }),
    );
    // walk/type/read play columns [0,1,2,1]; keep seven like the old rows.
    return [f[0], f[1], f[2], f[3], f[0], f[0], f[0]];
  };
  const frames = [row(ROW.down), row(ROW.up), row(ROW.right)];
  frameCache.set(name, frames);
  return frames;
}

/** Paint a built-in's portrait (head and shoulders of its first front frame)
 *  to fill the canvas. Returns false when the character has no sheet. */
export async function paintTeamPortrait(ctx: CanvasRenderingContext2D, name: string): Promise<boolean> {
  const sheet = SHEETS[name as BuiltinCharacterName];
  if (!sheet) return false;
  const { cw, ch } = meta[sheet.key];
  const img = await loadImage(sheet.url);
  const { width: W, height: H } = ctx.canvas;
  // Fit the whole standing frame into the canvas, bottom-aligned.
  const k = Math.min(W / cw, H / ch);
  const dw = cw * k;
  const dh = ch * k;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, cw, ch, (W - dw) / 2, H - dh, dw, dh);
  return true;
}

// ── Phase 4: habit poses (Boss, Reviewer, Penny) ──────────────────────────
const habitUrls = import.meta.glob('@/assets/people/habits/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** A pose ready for CharacterSprite.showPose: texture plus where to put it in
 *  the sprite's local space so its head lines up with the walk frame's head. */
export interface HabitPose { texture: Texture; scale: number; x: number; y: number }

const poseCache = new Map<string, Promise<HabitPose | null>>();

/** Load a habit pose, e.g. ('michael', 'point'). Null if there is none. */
export function getHabitPose(name: string, habit: string): Promise<HabitPose | null> {
  const id = `${name}/${habit}`;
  let p = poseCache.get(id);
  if (!p) {
    p = (async () => {
      const sheet = SHEETS[name as BuiltinCharacterName];
      const who = sheet && (habitData as Record<string, { wx: number; wt: number; habits: { name: string; rel: number; hx: number; ht: number }[] }>)[sheet.key];
      const h = who?.habits.find((x) => x.name === habit);
      const url = Object.entries(habitUrls).find(([k]) => k.endsWith(`/${sheet?.key}-${habit}.png`))?.[1];
      if (!sheet || !who || !h || !url) return null;
      const { cw, ch } = meta[sheet.key];
      const img = await loadImage(url);
      const texture = new Texture({ source: new ImageSource({ resource: img, scaleMode: 'linear' }) });
      const u = FLOOR_HEIGHT / ch;               // local units per walk-sheet px
      const scale = h.rel * u;                   // habit px → local units
      return { texture, scale, x: (who.wx - cw / 2) * u - h.hx * scale, y: (who.wt - ch) * u - h.ht * scale };
    })();
    poseCache.set(id, p);
  }
  return p;
}
