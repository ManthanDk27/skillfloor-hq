import { isReviewerTemp } from '@/store/staff';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/store';
import { tasksOf, useTaskLedger } from '@/store/taskLedger';
import { actionWords } from '@shared/floorActionWord';
import { labelKeyByStatus, type StatusKind } from './PixelBadge';
import { SpritePortrait } from './SpritePortrait';

/**
 * SkillFloor HQ: the Team tab. One staff card per office worker: a big face,
 * the name, a status dot, what they are on now, how many tasks are done and
 * left, a bar, and the tokens their session holds. Clicking a card selects
 * that worker on the floor.
 */

const DOT: Partial<Record<string, string>> = {
  working: 'var(--cth-status-working)',
  thinking: 'var(--cth-status-thinking)',
  blocked: 'var(--cth-status-blocked)',
  success: 'var(--cth-status-success)',
  waiting: 'var(--cth-status-waiting)'
};

function fmtTokens(n?: number): string | null {
  if (!n) return null;
  return n < 1000 ? `${n} tokens` : `${Math.round(n / 1000)}k tokens`;
}

export function TeamCards() {
  const { t } = useTranslation();
  const agents = useStore((s) => s.agents).filter((a) => !isReviewerTemp(a));
  const select = useStore((s) => s.select);
  const selectedId = useStore((s) => s.selectedId);
  const { tasks } = useTaskLedger(5000);
  const team = [...agents].sort((a, b) => Number(!!b.isGod) - Number(!!a.isGod));

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {team.map((a) => {
        const mine = a.isGod ? (tasks ?? []) : tasksOf(tasks, a.id);
        const done = mine.filter((x) => x.status === 'done').length;
        const left = mine.length - done;
        const doing = mine.find((x) => x.status === 'doing');
        // The Boss counts the whole team's tasks but is never "on" one himself.
        const now = a.status !== 'idle' && a.action ? actionWords(a.action, t) : a.isGod ? 'running the office' : (doing?.title ?? '—');
        const statusWord = t(labelKeyByStatus[a.status as StatusKind] ?? 'status.idle');
        const tokens = fmtTokens(a.contextTokens);
        const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
        return (
          <button
            key={a.id}
            onClick={() => select(a.id)}
            style={{
              display: 'flex', gap: 12, padding: 12, textAlign: 'left', cursor: 'pointer',
              border: 'none', background: 'var(--cth-paper-100)', borderRadius: 'var(--cth-radius)',
              boxShadow: a.id === selectedId ? 'inset 0 0 0 3px var(--cth-primary)' : 'inset 0 0 0 2px var(--cth-ink-300)',
              fontFamily: 'var(--cth-font-ui)'
            }}
          >
            <span style={{
              width: 72, height: 72, flexShrink: 0, borderRadius: 'var(--cth-radius-sm)', overflow: 'hidden',
              background: `var(--cth-${a.accent}-light)`, boxShadow: 'inset 0 0 0 2px var(--cth-ink-300)',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center'
            }}>
              <SpritePortrait character={a.character} size={68} />
            </span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--cth-ink-900)' }}>{a.name}</span>
                {tokens && <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--cth-ink-500)' }}>{tokens}</span>}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--cth-ink-500)' }}>
                <span style={{ width: 9, height: 9, borderRadius: 5, background: DOT[a.status] ?? 'var(--cth-status-idle)' }} />
                {statusWord}
              </span>
              <span style={{ fontSize: 13, color: 'var(--cth-ink-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Now: {now}
              </span>
              <span style={{ fontSize: 12, color: 'var(--cth-ink-500)' }}>
                {mine.length ? `Done ${done} · Left ${left}` : 'No tasks yet'}
              </span>
              <span style={{ height: 8, borderRadius: 4, background: '#E2EAE2', overflow: 'hidden', marginTop: 2 }}>
                <span style={{ display: 'block', width: `${pct}%`, height: '100%', borderRadius: 4, background: 'var(--cth-primary)' }} />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
