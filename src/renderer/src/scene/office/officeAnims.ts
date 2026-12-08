// Phase 4: small office animations drawn in code (no new art).
import { Container, Graphics } from 'pixi.js';

const ART_W = 1672;

/** The monitor at a workstation: dark screen with four code lines that type
 *  across while the worker is busy (preview 3's `.screen`). */
export class WorkScreen {
  readonly container = new Container();
  private g = new Graphics();
  private on = false;
  private t = 0;
  private k: number;

  /** `seat` is the worker's seat pose in map px (x = chair centre, z = chair top). */
  constructor(seat: { x: number; z: number }, mapWidthPx: number) {
    this.k = mapWidthPx / ART_W;
    const cx = seat.x / this.k, cy = seat.z / this.k;
    this.container.position.set((cx - 29) * this.k, (cy - 56) * this.k);
    this.container.scale.set(this.k);
    this.container.zIndex = seat.z - 1; // just behind the seated worker
    this.container.eventMode = 'none';
    this.container.alpha = 0;
    this.container.addChild(this.g);
  }

  setOn(on: boolean): void { this.on = on; }

  update(dt: number): void {
    // Fade in/out over 0.3 s, like preview 3.
    const a = this.container.alpha;
    this.container.alpha = this.on ? Math.min(1, a + dt / 0.3) : Math.max(0, a - dt / 0.3);
    if (this.container.alpha === 0) return;
    this.t += dt;
    const g = this.g.clear();
    g.roundRect(0, 0, 54, 24, 2).fill({ color: 0x16202e });
    const colors = [0x5ee07a, 0x8fd0ff, 0xffd479, 0x5ee07a];
    colors.forEach((c, i) => {
      // 1.4 s loop in 7 steps, each line 0.35 s behind the one above.
      const p = (((this.t - i * 0.35) % 1.4) + 1.4) % 1.4 / 1.4;
      const w = 3 + Math.floor(p * 7) / 7 * 41;
      g.roundRect(4, 3 + i * 6, w, 3, 1).fill({ color: c });
    });
  }

  destroy(): void {
    this.container.parent?.removeChild(this.container);
    this.container.destroy({ children: true });
  }
}
