// Phase 3: fixed walkways, taken from preview 3's routes (art px). Workers use
// the gap left of their desk column, the top aisle to the Boss, and the
// corridor into the Reviewer's office. Every walk follows this small graph, so
// nobody cuts across desks or chairs.

type Pt = { x: number; y: number };

const ART_W = 1672;
const COLS = [585, 779, 973, 1167];
const CHAIR = [480, 615, 750];
const GAPS = COLS.map((x) => x - 97);   // the floor strip left of each desk column
const STAND = CHAIR.map((y) => y + 45); // standing beside a chair
const TOP = 402;                        // top aisle, under the meeting room glass
const BOTTOM = 822;                     // strip above the bottom wall
// Queue places (y) at x = Q_X, one body height (~90 px) apart so nobody
// overlaps: two outside the Boss's door, two outside the Reviewer's.
const Q_BOSS = [455, 545];
const Q_REV = [665, 760];
const Q_X = 415;

const art: Record<string, Pt> = {};
const links: Array<[string, string]> = [];
const node = (n: string, x: number, y: number) => { art[n] = { x, y }; };
const link = (...ns: string[]) => { for (let i = 1; i < ns.length; i++) links.push([ns[i - 1], ns[i]]); };

// Top aisle, Boss office door to the last desk column.
// Three places in front of the Boss's desk (left, middle, right), each
// stepped into from a passing lane just below, so nobody walks through anyone.
node('bossDoor', 430, 404);
link('bossDoor', `g0_${TOP}`);
node('bossLane', 400, 428);
link('bossDoor', 'bossLane');
[['bossL', 205], ['bossM', 280], ['bossR', 355]].forEach(([n, x]) => {
  node(n as string, x as number, 404);
  node(`${n}Lane`, x as number, 428);
  link(`${n}Lane`, n as string);
});
link('bossLane', 'bossRLane', 'bossMLane', 'bossLLane');
// Desk-column gaps, top to bottom, with each chair's standing spot beside them.
GAPS.forEach((gx, c) => {
  // The first gap also has a stop beside each queue place.
  const extra = c === 0 ? [...Q_BOSS, ...Q_REV] : [];
  const ys = [...new Set([TOP, ...STAND, 600, BOTTOM, ...extra])].sort((a, b) => a - b);
  ys.forEach((y) => node(`g${c}_${y}`, gx, y));
  link(...ys.map((y) => `g${c}_${y}`));
  if (c > 0) link(`g${c - 1}_${TOP}`, `g${c}_${TOP}`);
  STAND.forEach((y, r) => { node(`s${c}${r}`, COLS[c] - 50, y); link(`g${c}_${y}`, `s${c}${r}`); });
});
// The Reviewer's corridor and the spot in front of her desk.
// Three places in front of her desk, like the Boss's, stepped into from a
// lane just below them.
node('revHall', 420, 600); node('revDoor', 345, 612); node('revIn', 305, 640); node('revLane', 305, 785);
link('g0_600', 'revHall', 'revDoor', 'revIn', 'revLane');
[['revR', 260], ['revM', 195], ['revL', 130]].forEach(([n, x]) => {
  node(n as string, x as number, 738);
  node(`${n}Lane`, x as number, 785);
  link(`${n}Lane`, n as string);
});
link('revLane', 'revRLane', 'revMLane', 'revLLane');
// Break room: past Penny, through the door in its left wall, to the coffee
// machine and the two chairs that face the room.
node('eastAisle', 1180, 402); node('breakDoor', 1265, 360); node('breakIn', 1345, 362);
node('coffee', 1392, 256);
node('cafe0', 1424, 300); node('cafe1', 1534, 300); node('cafeTop', 1480, 250);
link(`g3_${TOP}`, 'eastAisle', 'breakDoor', 'breakIn', 'coffee', 'cafe0');
link('coffee', 'cafeTop', 'cafe1');
// Entrance hall: the door, the strip above the wall, and waiting spots.
node('door', 805, 900); node('doorIn', 805, BOTTOM);
link('door', 'doorIn', `g1_${BOTTOM}`); link('doorIn', `g2_${BOTTOM}`);
link(`g0_${BOTTOM}`, `g1_${BOTTOM}`); link(`g2_${BOTTOM}`, `g3_${BOTTOM}`); // bottom aisle
[[765, 893], [845, 893], [735, 925], [875, 925]].forEach(([x, y], i) => { node(`hall${i}`, x, y); link('door', `hall${i}`); });
// Queues: a straight line on the clear floor left of the first desk column.
// Each place is reached from the side (the desk gap), never through the line;
// the front place also opens onto the door it waits for.
Q_BOSS.forEach((y, i) => { node(`qBoss${i}`, Q_X, y); link(`g0_${y}`, `qBoss${i}`); });
Q_REV.forEach((y, i) => { node(`qRev${i}`, Q_X, y); link(`g0_${y}`, `qRev${i}`); });
link('qBoss0', 'bossDoor');
link('qRev0', 'revHall');

// Floor 2 (office-floor2.png), drawn FLOOR2_X art px to the right of floor 1.
// Its seven desk columns are reached from the bottom aisle; its door and
// floor 1's are one doorway (the stairs): walking through it jumps floors.
export const FLOOR2_X = 1672 + 240;
export const COLS2 = [238, 442, 642, 842, 1040, 1239, 1438];
export const CHAIR2 = [451, 581, 713];
{
  const X = FLOOR2_X, BOTTOM2 = 800, STAND2 = CHAIR2.map((y) => y + 45);
  COLS2.forEach((cx, c) => {
    const ys = [...STAND2, BOTTOM2];
    ys.forEach((y) => node(`f2g${c}_${y}`, X + cx - 100, y));
    link(...ys.map((y) => `f2g${c}_${y}`));
    if (c > 0) link(`f2g${c - 1}_${BOTTOM2}`, `f2g${c}_${BOTTOM2}`);
    STAND2.forEach((y, r) => { node(`f2s${c}${r}`, X + cx - 50, y); link(`f2g${c}_${y}`, `f2s${c}${r}`); });
  });
  node('door2', X + 805, 900); node('doorIn2', X + 805, BOTTOM2);
  link('door2', 'doorIn2', `f2g3_${BOTTOM2}`); link('doorIn2', `f2g4_${BOTTOM2}`);
  link('door', 'door2'); // the stairs
}

let pts: Record<string, Pt> = {};
let adj = new Map<string, string[]>();

/** Scale the graph to the map (call once the office is laid out). */
export function setOfficeRoutes(mapWidthPx: number): void {
  const k = mapWidthPx / ART_W;
  pts = Object.fromEntries(Object.entries(art).map(([n, p]) => [n, { x: p.x * k, y: p.y * k }]));
  adj = new Map(Object.keys(art).map((n) => [n, []]));
  for (const [a, b] of links) { adj.get(a)!.push(b); adj.get(b)!.push(a); }
}

/** A named route point in map px (e.g. 'boss', 'rev', 'qBoss0', 'hall2'). */
export function routePoint(name: string): Pt { return pts[name]; }

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (p: Pt) => {
  let best = '', bd = Infinity;
  for (const [n, q] of Object.entries(pts)) { const d = dist(p, q); if (d < bd) { bd = d; best = n; } }
  return best;
};

/** The points (map px) to walk from `from` to `to` along the routes, ending
 *  exactly at `to`; null if the routes are not set up. */
export function routePoints(from: Pt, to: Pt): Pt[] | null {
  if (!adj.size) return null;
  const a = nearest(from), b = nearest(to);
  // Dijkstra over a few dozen nodes.
  const d = new Map<string, number>([[a, 0]]);
  const prev = new Map<string, string>();
  const open = new Set([a]);
  while (open.size) {
    let u = ''; let du = Infinity;
    for (const n of open) { const v = d.get(n)!; if (v < du) { du = v; u = n; } }
    open.delete(u);
    if (u === b) break;
    for (const v of adj.get(u)!) {
      const nd = du + dist(pts[u], pts[v]);
      if (nd < (d.get(v) ?? Infinity)) { d.set(v, nd); prev.set(v, u); open.add(v); }
    }
  }
  if (!d.has(b)) return null;
  const chain: string[] = [b];
  while (chain[0] !== a) chain.unshift(prev.get(chain[0])!);
  const out = chain.map((n) => pts[n]);
  if (out.length && dist(out[0], from) < 1) out.shift();
  if (!out.length || dist(out[out.length - 1], to) >= 1) out.push(to);
  return keepRight(from, out);
}

/** Walk on the right-hand side of each path (map px), so two people going
 *  opposite ways pass side by side instead of into each other. The last
 *  point (where they stop) stays exact. */
const KEEP_RIGHT = 4;
function keepRight(from: Pt, path: Pt[]): Pt[] {
  const all = [from, ...path];
  const normal = (a: Pt, b: Pt) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l }; // right of travel, screen y down
  };
  return path.map((p, i) => {
    if (i === path.length - 1) return p;
    const n1 = normal(all[i], p), n2 = normal(p, all[i + 2]);
    const nx = n1.x + n2.x, ny = n1.y + n2.y, l = Math.hypot(nx, ny) || 1;
    return { x: p.x + (nx / l) * KEEP_RIGHT, y: p.y + (ny / l) * KEEP_RIGHT };
  });
}
