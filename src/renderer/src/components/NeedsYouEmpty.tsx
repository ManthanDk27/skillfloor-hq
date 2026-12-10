import { useEffect, useState } from 'react';
import { agoText, useFloorActivity } from '@/store/floorActivity';
import { useStore } from '@/store/store';
import { terminalAutomationBlockFor } from './terminalPool';

/**
 * SkillFloor HQ: the Needs you tab when nothing is waiting on the person: a
 * small pixel robot, one friendly line, and the floor's recent activity under it.
 */

// A 16×12 pixel robot. Each letter is a colour, '.' is see-through.
const ROBOT = [
  '.......aa.......',
  '.......aa.......',
  '..bbbbbbbbbbbb..',
  '..bccccccccccb..',
  'bbbcddddddddcbbb',
  'bbbcdeedddeedcbb',
  'bbbcdeedddeedcbb',
  '..bcddddddddcb..',
  '..bcddeeeeddcb..',
  '..bccccccccccb..',
  '..bbbbbbbbbbbb..',
  '....bb....bb....'
];
const PAL: Record<string, string> = { a: '#5A6470', b: '#46505F', c: '#C8D2DC', d: '#28343F', e: '#78E6C8' };

function Robot({ px = 5 }: { px?: number }) {
  return (
    <svg width={16 * px} height={12 * px} viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden>
      {ROBOT.flatMap((row, y) => [...row].map((ch, x) => ch === '.' ? null : (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PAL[ch]} />
      )))}
    </svg>
  );
}

export function NeedsYouEmpty() {
  const events = useFloorActivity();
  const agents = useStore((s) => s.agents);
  const select = useStore((s) => s.select);
  // A worker can be stuck without a question card (it asks in its terminal):
  // then this screen names them instead of saying nothing needs you.
  // Also one held by a Claude question on its screen (a start-up menu like
  // "use my browser?"), which sets no status: it only waits.
  const asking = (a: { ptyId?: string }): boolean => {
    const b = a.ptyId ? terminalAutomationBlockFor(a.ptyId) : null;
    return b === 'setup' || b === 'picker' || b === 'question';
  };
  const stuck = agents.filter((a) => a.status === 'blocked' || asking(a));
  const requestTab = useStore((s) => s.requestCommandCenterTab);
  // Re-render every few seconds so a new question and "2m ago" stay true.
  const [, tick] = useState(0);
  useEffect(() => { const iv = setInterval(() => tick((n) => n + 1), 3000); return () => clearInterval(iv); }, []);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontFamily: 'var(--cth-font-ui)' }}>
      {stuck.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {stuck.map((a) => (
            <div key={a.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--cth-paper-100)',
              borderRadius: 'var(--cth-radius)', boxShadow: 'inset 0 0 0 2px var(--cth-status-blocked)'
            }}>
              <span style={{ fontSize: 24 }}>🙋</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 700, fontSize: 15, color: 'var(--cth-ink-900)' }}>{a.name} needs you</span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--cth-ink-500)' }}>
                  {a.status !== 'blocked' && asking(a) ? (a.isGod ? 'He is asking you a question in his terminal' : 'Claude is asking them a question in their terminal') : (a.action || 'waiting for your answer in their terminal')}
                </span>
              </span>
              <button onClick={() => { select(a.id); requestTab('terminal'); }} style={{
                border: 'none', cursor: 'pointer', borderRadius: 'var(--cth-radius-sm)', padding: '7px 12px',
                background: 'var(--cth-primary)', color: 'var(--cth-primary-text)', fontWeight: 700, fontSize: 12,
                fontFamily: 'var(--cth-font-ui)', flexShrink: 0
              }}>Go to {a.name}</button>
            </div>
          ))}
        </div>
      ) : (
      <div style={{ textAlign: 'center', padding: '18px 12px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative', padding: '0 28px' }}>
          <span style={{ position: 'absolute', left: 0, top: 4, fontSize: 16 }}>✨</span>
          <span style={{ position: 'absolute', right: 0, top: 30, fontSize: 14 }}>✨</span>
          <Robot />
        </div>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--cth-ink-900)' }}>Nothing needs you right now. 😊</div>
        <div style={{ fontSize: 13, color: 'var(--cth-ink-500)', maxWidth: 280 }}>
          When a worker gets stuck and needs your answer, it shows up here.
        </div>
      </div>
      )}
      <div style={{ background: 'var(--cth-paper-100)', borderRadius: 'var(--cth-radius)', boxShadow: 'inset 0 0 0 2px var(--cth-ink-300)', padding: '12px 14px' }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--cth-ink-900)', marginBottom: 6 }}>Recent activity</div>
        {events.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--cth-ink-500)', padding: '6px 0' }}>
            Nothing has happened yet. Tell the Boss what to build.
          </div>
        )}
        {events.slice(0, 12).map((e, i) => (
          <div key={e.id} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
            borderTop: i ? '1px solid #E2EAE2' : undefined
          }}>
            <span style={{
              width: 34, height: 34, borderRadius: 17, background: '#E8F0E8', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
            }}>{e.icon}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 700, fontSize: 13, color: 'var(--cth-ink-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.title}</span>
              {e.sub && <span style={{ display: 'block', fontSize: 12, color: 'var(--cth-ink-500)' }}>{e.sub}</span>}
            </span>
            <span style={{ fontSize: 11, color: 'var(--cth-ink-500)', flexShrink: 0 }}>{agoText(e.ts)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
