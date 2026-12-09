/** SkillFloor sign in bubble: where the Boss is on screen (canvas CSS px).
 *  The mounted floor sets the reader; null before the floor is up. Its own
 *  module so the overlay does not pull the lazily loaded floor in. */
let reader: (() => { x: number; y: number } | null) | null = null;
export function setBossAnchor(fn: typeof reader): void { reader = fn; }
export function bossScreenPoint(): { x: number; y: number } | null {
  try { return reader ? reader() : null; } catch { return null; } // a torn down floor
}
