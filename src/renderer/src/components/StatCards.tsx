import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TasksKanban } from './TasksKanban';
import { isReviewerTemp } from '@/store/staff';
import { useStore } from '@/store/store';
import { useTaskLedger } from '@/store/taskLedger';

/**
 * SkillFloor HQ: the stat cards along the bottom strip: workers active, tasks
 * done, Penny's token count, and the office status. Every number is live: the
 * store's agents and the hive task ledger. Tasks and Penny open a small card
 * above themselves (a second click or a few seconds closes it); the office
 * status, when someone needs you, takes you to them.
 */

const CARD_H = 92;
const POP_MS = 10_000;

function fmt(n: number): string {
  return n < 1000 ? String(n) : n < 1_000_000 ? `${Math.round(n / 1000)}k` : `${(n / 1_000_000).toFixed(1)}M`;
}

type Meter = { usedPercent: number; resetsAt: number | null };

function Stat({ icon, label, value, sub, small, onClick, open }: {
  icon: string; label: string; value: string; sub: string; small?: boolean; onClick?: () => void; open?: boolean;
}) {
  const style = {
    height: CARD_H, minWidth: small ? 0 : 150, flexShrink: 0, display: 'flex', alignItems: 'center', gap: small ? 8 : 10,
    padding: small ? '0 10px' : '0 12px', background: open ? 'var(--cth-cream-100)' : 'var(--cth-paper-100)', borderRadius: 'var(--cth-radius)',
    boxShadow: `inset 0 0 0 2px ${open ? 'var(--cth-primary)' : 'var(--cth-ink-300)'}`, border: 0,
    fontFamily: 'var(--cth-font-ui)', boxSizing: 'border-box' as const, textAlign: 'left' as const,
    cursor: onClick ? 'pointer' : 'default',
  };
  const body = (
    <>
      <span style={{
        width: small ? 30 : 38, height: small ? 30 : 38, borderRadius: 19, background: 'var(--cth-mint-light)', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: small ? 15 : 18
      }}>{icon}</span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, whiteSpace: 'nowrap' }}>
        <span style={{ fontFamily: 'var(--sf-font-title)', fontSize: 13, fontWeight: 800, color: 'var(--cth-ink-700)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--sf-font-title)', fontSize: small ? 15 : 17, fontWeight: 900, color: 'var(--cth-ink-900)' }}>{value}</span>
        <span style={{ fontSize: 11, color: 'var(--cth-ink-500)' }}>{sub}</span>
      </span>
    </>
  );
  return onClick
    ? <button type="button" aria-expanded={open} onClick={onClick} style={style}>{body}</button>
    : <div style={style}>{body}</div>;
}

/** A card floating above `anchor` (fixed, so the scrolling strip can't clip it). */
function Pop({ anchor, title, children, board, onClose }: {
  anchor: HTMLElement | null; title: string; children: ReactNode;
  /** SkillFloor HQ: the big task-board pop-up, in the Tasks tab's light blue, with a close button. */
  board?: boolean; onClose?: () => void;
}) {
  if (!anchor) return null;
  const r = anchor.getBoundingClientRect();
  return (
    <div role="dialog" aria-label={title} style={{
      position: 'fixed', bottom: window.innerHeight - r.top + 8, right: Math.max(8, window.innerWidth - r.right),
      width: board ? 'min(760px, calc(100vw - 32px))' : 320, maxHeight: board ? 'min(620px, 72vh)' : 360,
      overflowY: 'auto', zIndex: 50, padding: board ? 0 : '12px 14px', boxSizing: 'border-box',
      background: board ? 'var(--sf-tab-tasks)' : 'var(--cth-paper-100)', borderRadius: 10,
      boxShadow: '0 6px 24px rgba(0,0,0,0.18), inset 0 0 0 2px var(--cth-primary)',
      fontFamily: 'var(--cth-font-ui)', fontSize: 13, color: 'var(--cth-ink-900)'
    }}>
      <div style={{
        fontFamily: 'var(--sf-font-title)', fontSize: board ? 19 : 15, fontWeight: 900, marginBottom: board ? 0 : 8,
        display: 'flex', alignItems: 'center', gap: 8, padding: board ? '12px 14px 4px' : 0
      }}>
        <span style={{ flex: 1 }}>{title}</span>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" style={{
            border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 18, lineHeight: 1,
            color: 'var(--cth-ink-900)', padding: '2px 6px'
          }}>✕</button>
        )}
      </div>
      {children}
    </div>
  );
}

function Bar({ label, m }: { label: string; m: Meter | null }) {
  const p = m ? Math.min(100, Math.max(0, Math.round(m.usedPercent))) : null;
  const colour = p == null ? '#ccc' : p >= 85 ? '#d9534f' : p >= 60 ? '#e6a528' : '#4caf6a';
  const left = m?.resetsAt ? Math.max(0, Math.round((m.resetsAt - Date.now()) / 60_000)) : null;
  const reset = left == null ? '' : left >= 1440 ? ` · resets in ${Math.round(left / 1440)} d` : ` · resets in ${Math.floor(left / 60)} h ${left % 60} min`;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
        <b>{label}</b><span style={{ color: 'var(--cth-ink-500)' }}>{p == null ? 'not known yet' : `${p}% used${reset}`}</span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: 'var(--cth-ink-100)', marginTop: 3 }}>
        <div style={{ width: `${p ?? 0}%`, height: 8, borderRadius: 4, background: colour }} />
      </div>
    </div>
  );
}

export function StatCards() {
  const agents = useStore((s) => s.agents);
  const { tasks } = useTaskLedger(5000);
  const workers = agents.filter((a) => !a.isGod && !isReviewerTemp(a));
  const active = workers.filter((a) => a.status === 'working' || a.status === 'thinking').length;
  const all = tasks ?? [];
  const done = all.filter((x) => x.status === 'done');
  const tokens = agents.reduce((n, a) => n + (a.contextTokens ?? 0), 0);
  const stuck = agents.filter((a) => a.status === 'blocked');
  // The safety line: while it is down, workers run unchecked and uncounted, so say so.
  const [hooksUp, setHooksUp] = useState(true);
  useEffect(() => {
    const check = (): void => { void window.cth.hooksUp().then(setHooksUp); };
    check();
    const id = window.setInterval(check, 10_000);
    return () => window.clearInterval(id);
  }, []);
  const ok = stuck.length === 0 && hooksUp;

  const [open, setOpen] = useState<'tasks' | 'penny' | null>(null);
  const tasksRef = useRef<HTMLDivElement>(null);
  const pennyRef = useRef<HTMLDivElement>(null);
  const [limits, setLimits] = useState<{ five: Meter | null; week: Meter | null } | null>(null);
  const toggle = (which: 'tasks' | 'penny') => setOpen((o) => (o === which ? null : which));
  // A pop closes on its own after a few seconds; the task board stays until closed.
  useEffect(() => {
    if (!open || open === 'tasks') return;
    const t = window.setTimeout(() => setOpen(null), POP_MS);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (open !== 'penny') return;
    void window.cth.usageLimits({ fresh: false }).then((snap) => {
      const claude = snap.engines.find((e) => e.engine === 'claude');
      const pick = (kind: '5h' | 'weekly'): Meter | null => {
        const w = claude?.windows.find((x) => x.kind === kind);
        return w ? { usedPercent: w.usedPercent, resetsAt: w.resetsAt } : null;
      };
      setLimits({ five: pick('5h'), week: pick('weekly') });
    }, () => setLimits({ five: null, week: null }));
  }, [open]);

  const goToNeed = () => {
    const st = useStore.getState();
    if (stuck.length === 1) st.select(stuck[0].id);
    st.requestCommandCenterTab('human');
  };

  return (
    // Pinned to the strip's right edge: the worker cards scroll under it.
    <div style={{
      position: 'sticky', right: 0, marginLeft: 'auto', flexShrink: 0, zIndex: 1,
      display: 'flex', alignItems: 'center', gap: 10, alignSelf: 'stretch',
      paddingLeft: 12, background: 'var(--cth-paper-200)'
    }}>
      {/* With nothing to count yet, each card says what will fill it rather than a 0. */}
      <Stat small icon="👥" label="Workers"
        value={workers.length ? `${active} of ${workers.length} working` : 'No workers yet'}
        sub={workers.length ? (active ? 'busy at their desks' : 'waiting for a task') : 'the Boss hires them'} />
      <div ref={tasksRef}>
        <Stat icon="✅" label="Tasks" open={open === 'tasks'} onClick={() => toggle('tasks')}
          value={all.length ? `${done.length} of ${all.length} done` : 'No tasks yet'}
          sub={all.length ? (done.length === all.length ? 'all finished 🎉' : `${all.length - done.length} still to do`) : 'tell the Boss what to build'} />
      </div>
      <div ref={pennyRef}>
        <Stat icon="🪙" label="Penny" open={open === 'penny'} onClick={() => toggle('penny')}
          value={tokens ? `${fmt(tokens)} tokens` : 'Nothing spent'}
          sub={tokens ? 'in use right now' : 'she counts every token'} />
      </div>
      <button
        type="button"
        disabled={ok}
        onClick={goToNeed}
        title={ok ? undefined : hooksUp ? 'Show what is needed' : 'The app cannot reach its safety line, often because an old copy of the app is still closing. It keeps retrying.'}
        style={{
          height: CARD_H, minWidth: 180, flexShrink: 0, padding: '0 14px', boxSizing: 'border-box', border: 0,
          display: 'flex', alignItems: 'center', gap: 14, borderRadius: 'var(--cth-radius)', textAlign: 'left',
          background: ok ? 'var(--sf-status-ok, #244834)' : 'var(--sf-status-bad, #7A3A2E)', fontFamily: 'var(--cth-font-ui)', cursor: ok ? 'default' : 'pointer'
        }}>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 6, whiteSpace: 'nowrap' }}>
          <span style={{ fontFamily: 'var(--sf-font-title)', fontSize: 17, fontWeight: 900, color: '#FFFFFF' }}>Office status</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: ok ? '#C8F0D2' : '#FFD9D2' }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: ok ? '#6EDC8C' : '#FF8A78' }} />
            {ok ? 'All good' : !hooksUp ? 'Safety checks off' : stuck.length === 1 ? `${stuck[0].name} needs you` : `${stuck.length} workers need you`}
          </span>
          {!ok && <span style={{ fontSize: 11, color: '#FFD9D2' }}>{hooksUp ? 'click to see what' : 'reconnecting… costs not counted'}</span>}
        </span>
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 40, marginLeft: 'auto' }}>
          {[18, 28, 40].map((h) => <span key={h} style={{ width: 10, height: h, borderRadius: 3, background: ok ? '#78AA8C' : '#C9877B' }} />)}
        </span>
      </button>

      {open === 'tasks' && (
        <Pop board anchor={tasksRef.current} onClose={() => setOpen(null)}
          title={all.length ? `Tasks done ${done.length} of ${all.length}` : 'Tasks'}>
          <TasksKanban />
        </Pop>
      )}
      {open === 'penny' && (
        <Pop anchor={pennyRef.current} title="Penny's token count">
          <Bar label="5 hour limit" m={limits?.five ?? null} />
          <Bar label="Weekly limit" m={limits?.week ?? null} />
          <div style={{ fontSize: 12, color: 'var(--cth-ink-500)', margin: '2px 0 10px' }}>
            In use right now: <b style={{ color: 'var(--cth-ink-900)' }}>{fmt(tokens)} tokens</b> across {agents.length} {agents.length === 1 ? 'chat' : 'chats'}
          </div>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>How she keeps it low</div>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <li>The Boss hires a worker only when a job needs one, and sends it home when done.</li>
            <li>A circuit breaker stops a worker that loops or spends too much.</li>
            <li>Workers are told to be token-frugal: point to files instead of pasting them.</li>
            <li>With Auto-compact on (Settings), long chats are shrunk before they get costly.</li>
          </ul>
        </Pop>
      )}
    </div>
  );
}
