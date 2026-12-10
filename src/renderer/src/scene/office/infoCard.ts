// Click card: a small dark card above a worker's head with what they are
// doing now, what they finished and how much is left. For the Boss it shows
// the whole team. It stays a few seconds, then fades away.
import { Container, Graphics, Text } from 'pixi.js';

export interface CardInfo {
  name: string;
  status: string;      // agent status, e.g. 'working'
  now: string;         // what they are doing right now
  done: string[];      // finished task titles, newest last
  doneCount: number;
  total: number;
  team: boolean;       // the Boss: counts are the whole team's
}

const W = 132;            // card width (map px)
const PAD = 5;
const FONT = 'Inter, "Segoe UI", sans-serif'; // same face as Penny's card, readable at small sizes
const SHOW_SECONDS = 6;   // fully visible
const FADE_SECONDS = 0.6;
const Z = 2_000_000;      // above name tags (50000 + y) and signs, so no bubble covers the card

const STATUS: Record<string, [string, number]> = {
  working: ['working', 0x5ee07a],
  thinking: ['thinking', 0xffe066],
  waiting: ['waiting', 0xffd479],
  blocked: ['needs you', 0xff6b6b],
  compacting: ['tidying up', 0x9b7ede],
  looping: ['stuck', 0xff9f43],
  success: ['done', 0x5ee07a],
  idle: ['idle', 0xc4ccdc],
};

export class InfoCard {
  readonly container = new Container();
  private bg = new Graphics();
  private body = new Container();
  private left = 0;     // seconds until it starts to fade
  private fade = 0;     // 0..1 fade-out progress
  private h = 0;
  ownerId: string | null = null;

  constructor() {
    this.container.zIndex = Z;
    this.container.eventMode = 'none';
    this.container.visible = false;
    this.container.addChild(this.bg, this.body);
  }

  isOpenFor(id: string): boolean { return this.container.visible && this.ownerId === id && this.fade === 0; }

  open(id: string, info: CardInfo): void {
    this.ownerId = id;
    this.draw(info);
    this.left = SHOW_SECONDS;
    this.fade = 0;
    this.container.alpha = 1;
    this.container.visible = true;
  }

  close(): void { if (this.container.visible && this.fade === 0) { this.left = 0; this.fade = 0.0001; } }

  /** Keep the card above `head` (map px), inside the map, and run the fade. */
  update(dt: number, head: { x: number; y: number } | null, mapW: number): void {
    if (!this.container.visible) return;
    if (!head) { this.container.visible = false; return; }
    if (this.left > 0) this.left -= dt;
    else {
      this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
      this.container.alpha = 1 - this.fade;
      if (this.fade >= 1) { this.container.visible = false; this.ownerId = null; return; }
    }
    const x = Math.min(Math.max(head.x - W / 2, 2), mapW - W - 2);
    const y = Math.max(2, head.y - 36 - this.h);
    this.container.position.set(Math.round(x), Math.round(y));
    // Point the tail at the head even when the card is pushed sideways.
    this.drawBg(head.x - x);
  }

  private tailX = W / 2;
  private drawBg(tx?: number): void {
    if (tx !== undefined) {
      const t = Math.min(Math.max(tx, 8), W - 8);
      if (Math.abs(t - this.tailX) < 0.5 && this.bg.width) return;
      this.tailX = t;
    }
    this.bg.clear()
      .roundRect(0, 0, W, this.h, 4).fill({ color: 0x16202e }).stroke({ color: 0xffd479, width: 1 })
      .poly([this.tailX - 4, this.h, this.tailX + 4, this.h, this.tailX, this.h + 5]).fill({ color: 0x16202e });
  }

  private draw(info: CardInfo): void {
    this.body.removeChildren().forEach((c) => c.destroy());
    let y = PAD;
    const text = (s: string, x: number, size: number, color: number, bold = false, wrap = 0) => {
      const t = new Text({
        text: s, resolution: 8,
        style: { fontFamily: FONT, fontSize: size, fill: color, fontWeight: bold ? '800' : '600', wordWrap: wrap > 0, wordWrapWidth: wrap, breakWords: true },
      });
      t.position.set(x, y);
      this.body.addChild(t);
      return t;
    };
    const [label, color] = STATUS[info.status] ?? [info.status, 0x9aa4b8];
    text(info.name, PAD, 7.5, 0xffd479, true);
    const st = text(`● ${label}`, 0, 6.5, color);
    st.x = W - PAD - st.width;
    y += 10;
    const nowLabel = text('Now:', PAD, 6.5, 0xf4e7c8, true);
    const now = text(info.now.trim() || (info.team ? 'running the office' : '—'), PAD + nowLabel.width + 3, 6.5, 0xffffff, false, W - PAD * 2 - nowLabel.width - 3);
    y += Math.max(8, now.height) + 2;
    text(info.team ? 'Team finished:' : 'Done:', PAD, 6.5, 0xf4e7c8, true);
    y += 8;
    const done = info.done.slice(-3);
    if (done.length === 0) { text('nothing yet', PAD + 4, 6.5, 0xc4ccdc); y += 8; }
    for (const d of done) { const t = text(`✓ ${d}`, PAD + 4, 6.5, 0xc8f5d2, false, W - PAD * 2 - 4); y += t.height + 1; }
    y += 3;
    const leftN = info.total - info.doneCount;
    text(info.total === 0 ? 'Left: no tasks yet' : `Left: ${leftN} of ${info.total} tasks`, PAD, 6.5, 0xf4e7c8, true);
    y += 9;
    const bar = new Graphics();
    const bw = W - PAD * 2;
    const p = info.total > 0 ? info.doneCount / info.total : 0;
    bar.roundRect(PAD, y, bw, 4, 2).fill({ color: 0x3c465a });
    if (p > 0) bar.roundRect(PAD, y, Math.max(4, bw * p), 4, 2).fill({ color: 0x5ee07a });
    this.body.addChild(bar);
    y += 4 + PAD;
    this.h = Math.round(y);
    this.drawBg();
  }

  destroy(): void {
    this.container.parent?.removeChild(this.container);
    this.container.destroy({ children: true });
  }
}
