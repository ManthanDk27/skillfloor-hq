/* SkillFloor HQ: the small token board on the front of Penny's desk. A green
   dot blinks while the app runs; two block bars show the Claude 5 hour and
   weekly limits (refreshed once a minute by the floor). A click on the board
   or on Penny opens a little card with when each limit resets. */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { floorTexts } from './officeFront';

export interface BoardMeter { usedPercent: number; resetsAt: number | null }

/** Where the board sits on the desk front, and the click area (Penny and her
 *  desk), in art px (the office picture is 1672 wide). */
const BOARD = { x: 1093, y: 256, w: 136, h: 56 };
/** Drawn at this scale, centred on the desk front (fills it without covering the legs). */
const BOARD_SCALE = 1.27;
const HIT = { x: 1060, y: 150, w: 215, h: 175 };
const SEGS = 8;
const STEP = 7.5, SEG_W = 6;

const INK = 0x3c3228, FRAME = 0x46301f, PAPER = 0xfcfbf4, EMPTY = 0xe8e4d7, GOLD = 0xd6aa46;
const colourFor = (p: number) => (p >= 85 ? 0xd9534f : p >= 60 ? 0xe6a528 : 0x4caf6a);

function label(text: string, size: number, fill: number, bold = true): Text {
  const t = new Text({
    text, resolution: 6,
    style: { fontFamily: 'Inter, "Segoe UI", sans-serif', fontWeight: bold ? '800' : '600', fontSize: size, fill },
  });
  t.eventMode = 'none';
  t.roundPixels = true;
  floorTexts.add(t);
  return t;
}

function untilText(at: number | null, now: number): string {
  if (at === null) return 'reset time not known';
  const mins = Math.max(0, Math.round((at - now) / 60_000));
  const h = Math.floor(mins / 60), m = mins % 60;
  const d = new Date(at);
  const sameDay = d.toDateString() === new Date(now).toDateString();
  const clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const when = sameDay ? clock : `${d.toLocaleDateString([], { weekday: 'short' })} ${clock}`;
  if (h >= 24) return `resets ${when}`;
  return `resets in ${h > 0 ? `${h} h ` : ''}${m} min (${when})`;
}

export class PennyBoard {
  readonly container = new Container();
  private readonly k: number;
  private readonly bars: { g: Graphics; pct: Text }[] = [];
  private readonly dot = new Graphics();
  private readonly live: Text;
  private readonly pop = new Container();
  private readonly popBody: Text;
  private blinkT = 0;
  private five: BoardMeter | null = null;
  private week: BoardMeter | null = null;
  private popT = 0;

  constructor(mapWidthPx: number, artW: number, z: number) {
    const k = mapWidthPx / artW;
    this.k = k;
    const c = this.container;
    c.zIndex = z;
    c.sortableChildren = true;

    const b = new Container();
    b.scale.set(BOARD_SCALE);
    b.position.set((BOARD.x + BOARD.w / 2) * k - (BOARD.w * k * BOARD_SCALE) / 2, (BOARD.y - 6) * k);
    const W = BOARD.w * k, H = BOARD.h * k, u = k;
    const frame = new Graphics()
      .rect(2 * u, 2 * u, W, H).fill(0x54341f)              // shadow
      .rect(0, 0, W, H).fill(FRAME)
      .rect(2.5 * u, 2.5 * u, W - 5 * u, H - 5 * u).fill(PAPER);
    for (const [bx, by] of [[1, 1], [W / u - 4, 1], [1, H / u - 4], [W / u - 4, H / u - 4]]) {
      frame.rect(bx * u, by * u, 3 * u, 3 * u).fill(GOLD);
    }
    // The coin.
    frame.circle(12 * u, 11 * u, 5.5 * u).fill(0xf0be3c).stroke({ width: 1.4 * u, color: 0x966414 });
    frame.rect(11.2 * u, 7.5 * u, 1.6 * u, 7 * u).fill(0x966414);
    frame.moveTo(6 * u, 19.5 * u).lineTo(W - 6 * u, 19.5 * u).stroke({ width: 1.2 * u, color: 0xe1d7be });
    b.addChild(frame);
    const title = label('TOKENS', 11 * k, 0x6e4814);
    title.position.set(21 * u, 4.5 * u);
    b.addChild(title);
    this.live = label('LIVE', 8.5 * k, 0x168a3c);
    this.live.position.set(W - 40 * u, 6 * u);
    b.addChild(this.live, this.dot);
    this.dot.position.set(W - 11 * u, 11 * u);

    for (const [i, name] of ['5h', 'wk'].entries()) {
      const y = (22.5 * u) + i * 16 * u;
      const t = label(name, 10 * k, INK);
      t.position.set(7 * u, y);
      const g = new Graphics();
      g.position.set(26 * u, y + 2 * u);
      const pct = label('…', 12 * k, 0x1f1a14);
      pct.position.set(26 * u + SEGS * STEP * u + 3 * u, y - 0.5 * u);
      b.addChild(t, g, pct);
      this.bars.push({ g, pct });
    }
    c.addChild(b);

    // The reset card, above Penny.
    const popBg = new Graphics();
    this.popBody = label('', 15 * k, 0xffffff, false);
    this.popBody.style.lineHeight = 22 * k;
    this.popBody.position.set(12 * k, 10 * k);
    this.pop.addChild(popBg, this.popBody);
    this.pop.visible = false;
    this.pop.zIndex = 2;
    c.addChild(this.pop);

    // Click: the board or Penny herself.
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.hitArea = new Rectangle(HIT.x * k, HIT.y * k, HIT.w * k, HIT.h * k);
    c.on('pointertap', () => this.togglePop());
    this.drawBars();
  }

  /** New figures (called once a minute). Null: not known yet. */
  set(five: BoardMeter | null, week: BoardMeter | null): void {
    this.five = five; this.week = week;
    this.drawBars();
    if (this.pop.visible) this.drawPop();
  }

  private drawBars(): void {
    const u = this.k;
    [this.five, this.week].forEach((m, i) => {
      const { g, pct } = this.bars[i];
      g.clear();
      const p = m ? Math.max(0, Math.min(100, m.usedPercent)) : 0;
      const on = m ? Math.round((p / 100) * SEGS) : 0;
      for (let s = 0; s < SEGS; s++) {
        g.rect(s * STEP * u, 0, SEG_W * u, 9 * u).fill(s < on ? colourFor(p) : EMPTY);
      }
      pct.text = m ? `${Math.round(p)}%` : '…';
    });
  }

  private drawPop(): void {
    const now = Date.now();
    const line = (name: string, m: BoardMeter | null) =>
      m ? `${name}: ${Math.round(m.usedPercent)}% used\n  ${untilText(m.resetsAt, now)}` : `${name}: not read yet`;
    this.popBody.text = `Penny: your Claude limits\n${line('5 hour', this.five)}\n${line('Weekly', this.week)}`;
    const k = this.k;
    const w = this.popBody.width + 24 * k, h = this.popBody.height + 20 * k;
    const bg = this.pop.children[0] as Graphics;
    bg.clear()
      .roundRect(2 * k, 2 * k, w, h, 4 * k).fill({ color: 0x000000, alpha: 0.25 })
      .roundRect(0, 0, w, h, 5 * k).fill({ color: 0x14110e, alpha: 0.94 }).stroke({ width: 1.6 * k, color: GOLD });
    this.pop.position.set((BOARD.x + BOARD.w / 2) * k - w / 2, (HIT.y - 6) * k - h);
  }

  togglePop(): void {
    this.pop.visible = !this.pop.visible;
    this.popT = 0;
    if (this.pop.visible) this.drawPop();
  }

  /** Per frame: the blinking dot, and the card closes itself after a while. */
  update(dt: number): void {
    this.blinkT = (this.blinkT + dt) % 1.2;
    const on = this.blinkT < 0.6;
    const u = this.k;
    this.dot.clear();
    if (on) this.dot.circle(0, 0, 6 * u).fill({ color: 0x9be6aa, alpha: 0.75 });
    this.dot.circle(0, 0, 3.6 * u).fill(on ? 0x1ec850 : 0x1e6e37);
    this.live.alpha = on ? 1 : 0.55;
    if (this.pop.visible) {
      this.popT += dt;
      if (this.popT > 12) this.pop.visible = false;
    }
  }

  destroy(): void { this.container.destroy({ children: true }); }
}
