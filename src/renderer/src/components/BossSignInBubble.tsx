// SkillFloor: the first-run "sign me in" moment. When Claude is not signed in,
// the office dims and the Boss asks for it in a speech bubble pointing at him.
// "Not now" hides the bubble for this run; the Boss's card keeps the button.
import { useEffect, useState } from 'react';
import { useStore } from '@/store/store';
import { useClaudeSignIn, startBossSignIn, showBossTerminal } from '@/store/bossSignIn';
import { bossScreenPoint } from '@/scene/office/bossAnchor';

const BUBBLE_W = 340;
const INK = '#22302A';

export function BossSignInBubble() {
  const { signedIn, flow } = useClaudeSignIn();
  const hasBoss = useStore((s) => s.agents.some((a) => a.isGod));
  const [hidden, setHidden] = useState(false);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = signedIn === false && hasBoss && !hidden;

  // The camera can move, so follow the Boss a few times a second.
  useEffect(() => {
    if (!show) return;
    const tick = (): void => {
      const p = bossScreenPoint();
      setAt((old) => (p && old && Math.abs(old.x - p.x) < 1 && Math.abs(old.y - p.y) < 1) ? old : p);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [show]);

  if (!show) return null;

  const W = box?.clientWidth ?? 800;
  const H = box?.clientHeight ?? 600;
  const bubbleH = 170;
  // Beside the Boss (right if there is room, else left), clamped inside.
  const right = !at || at.x + 60 + BUBBLE_W < W - 12;
  const left = at ? (right ? at.x + 60 : at.x - 60 - BUBBLE_W) : (W - BUBBLE_W) / 2;
  const top = at ? Math.min(Math.max(12, at.y - 20), H - bubbleH - 12) : (H - bubbleH) / 2;
  const bx = Math.min(Math.max(12, left), W - BUBBLE_W - 12);
  const waiting = flow === 'waiting';

  return (
    <div
      ref={setBox}
      data-boss-sign-in-bubble
      style={{ position: 'absolute', inset: 0, background: 'rgba(18, 28, 22, 0.42)', zIndex: 20 }}
    >
      {at && (
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <circle cx={at.x} cy={at.y + 18} r={30} fill="none" stroke="#FFC54D" strokeWidth={4} />
          <polygon
            points={right
              ? `${bx + 2},${top + 34} ${bx + 2},${top + 66} ${at.x + 26},${at.y + 22}`
              : `${bx + BUBBLE_W - 2},${top + 34} ${bx + BUBBLE_W - 2},${top + 66} ${at.x - 26},${at.y + 22}`}
            fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round"
          />
        </svg>
      )}
      <div style={{
        position: 'absolute', left: bx, top, width: BUBBLE_W, boxSizing: 'border-box',
        background: '#FFFFFF', border: `3px solid ${INK}`, borderRadius: 14,
        padding: '16px 18px 14px', textAlign: 'center', fontFamily: 'var(--cth-font-ui)', color: INK,
        boxShadow: '3px 4px 0 rgba(18, 28, 22, 0.25)'
      }}>
        {/* Covers the tail's seam so the bubble and tail read as one shape. */}
        {at && <div style={{ position: 'absolute', top: 34, [right ? 'left' : 'right']: -3, width: 6, height: 32, background: '#FFFFFF' }} />}
        <div style={{ fontWeight: 800, fontSize: 18 }}>{waiting ? 'Finish in your browser' : "Hi! I'm your Boss."}</div>
        <div style={{ fontSize: 13.5, color: 'var(--cth-ink-700)', marginTop: 6, lineHeight: 1.4 }}>
          {waiting
            ? "Pick your Claude account in the tab that opened. I'll start the moment you're done."
            : "Connect me to Claude once and I'll start working. It all stays on this computer."}
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14 }}>
          {waiting ? (
            <button type="button" onClick={showBossTerminal} style={btn(false)}>Show my terminal</button>
          ) : (
            <button type="button" data-sign-in-button onClick={startBossSignIn} style={btn(true)}>Connect to Claude</button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setHidden(true)}
          style={{ marginTop: 10, background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--cth-ink-500)', fontFamily: 'var(--cth-font-ui)' }}
        >Not now</button>
      </div>
    </div>
  );
}

function btn(primary: boolean): React.CSSProperties {
  return {
    fontFamily: 'var(--cth-font-ui)', fontWeight: 700, fontSize: 14, padding: '9px 20px',
    borderRadius: 'var(--cth-radius-sm)', cursor: 'pointer',
    border: primary ? 'none' : '2px solid var(--cth-ink-300)',
    background: primary ? 'var(--cth-primary)' : '#FFFFFF',
    color: primary ? 'var(--cth-primary-text)' : 'var(--cth-ink-700)'
  };
}
