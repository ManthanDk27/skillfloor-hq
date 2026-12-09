import { isReviewerTemp } from '@/store/staff';
import { useStore } from '@/store/store';
import { useTaskLedger } from '@/store/taskLedger';

/**
 * SkillFloor HQ: the stat cards along the bottom strip, after Add agent:
 * workers active, tasks done, Penny's token count, and the office status.
 * Every number is live: the store's agents and the hive task ledger.
 */

const CARD_H = 92;

function fmt(n: number): string {
  return n < 1000 ? String(n) : n < 1_000_000 ? `${Math.round(n / 1000)}k` : `${(n / 1_000_000).toFixed(1)}M`;
}

function Stat({ icon, label, value, sub }: { icon: string; label: string; value: string; sub: string }) {
  return (
    <div style={{
      height: CARD_H, minWidth: 150, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px',
      background: '#FFFFFF', borderRadius: 'var(--cth-radius)', boxShadow: 'inset 0 0 0 2px var(--cth-ink-300)',
      fontFamily: 'var(--cth-font-ui)', boxSizing: 'border-box'
    }}>
      <span style={{
        width: 38, height: 38, borderRadius: 19, background: '#E8F0E8', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
      }}>{icon}</span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--cth-ink-500)' }}>{label}</span>
        <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--cth-ink-900)' }}>{value}</span>
        <span style={{ fontSize: 11, color: 'var(--cth-ink-500)' }}>{sub}</span>
      </span>
    </div>
  );
}

export function StatCards() {
  const agents = useStore((s) => s.agents);
  const { tasks } = useTaskLedger(5000);
  const workers = agents.filter((a) => !a.isGod && !isReviewerTemp(a));
  const active = workers.filter((a) => a.status === 'working' || a.status === 'thinking').length;
  const all = tasks ?? [];
  const done = all.filter((x) => x.status === 'done').length;
  const tokens = agents.reduce((n, a) => n + (a.contextTokens ?? 0), 0);
  const stuck = agents.filter((a) => a.status === 'blocked');
  const ok = stuck.length === 0;
  return (
    // Pinned to the strip's right edge: the worker cards scroll under it.
    <div style={{
      position: 'sticky', right: 0, marginLeft: 'auto', flexShrink: 0, zIndex: 1,
      display: 'flex', alignItems: 'center', gap: 10, alignSelf: 'stretch',
      paddingLeft: 12, background: 'var(--cth-paper-200)'
    }}>
      {/* With nothing to count yet, each card says what will fill it rather than a 0. */}
      <Stat icon="👥" label="Workers"
        value={workers.length ? `${active} of ${workers.length} working` : 'No workers yet'}
        sub={workers.length ? (active ? 'busy at their desks' : 'waiting for a task') : 'the Boss hires them per job'} />
      <Stat icon="✅" label="Tasks"
        value={all.length ? `${done} of ${all.length} done` : 'No tasks yet'}
        sub={all.length ? (done === all.length ? 'all finished 🎉' : `${all.length - done} still to do`) : 'tell the Boss what to build'} />
      <Stat icon="🪙" label="Penny"
        value={tokens ? `${fmt(tokens)} tokens` : 'Nothing spent'}
        sub={tokens ? 'in use right now' : 'she counts every token'} />
      <div style={{
        height: CARD_H, minWidth: 180, flexShrink: 0, padding: '0 14px', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', gap: 14, borderRadius: 'var(--cth-radius)',
        background: ok ? '#244834' : '#7A3A2E', fontFamily: 'var(--cth-font-ui)'
      }}>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 6, whiteSpace: 'nowrap' }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: '#FFFFFF' }}>Office status</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: ok ? '#C8F0D2' : '#FFD9D2' }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: ok ? '#6EDC8C' : '#FF8A78' }} />
            {ok ? 'All good' : stuck.length === 1 ? `${stuck[0].name} needs you` : `${stuck.length} workers need you`}
          </span>
        </span>
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 40, marginLeft: 'auto' }}>
          {[18, 28, 40].map((h) => <span key={h} style={{ width: 10, height: h, borderRadius: 3, background: ok ? '#78AA8C' : '#C9877B' }} />)}
        </span>
      </div>
    </div>
  );
}
