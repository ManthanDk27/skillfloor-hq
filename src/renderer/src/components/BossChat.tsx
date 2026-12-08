/* SkillFloor HQ: Boss chat. The Boss's real conversation, read from his CLI's
   own transcript (read only), shown as chat bubbles. Tool calls between two
   messages fold into one quiet "steps" line. The message box is the queue
   composer, so a message typed here goes in exactly as the terminal's would. */
import { useEffect, useRef, useState } from 'react';
import type { Agent } from '@/store/store';
import type { HistoryItem } from '@shared/history';
import { MessageQueueComposer } from './MessageQueueComposer';
import bossPortraitUrl from '@/assets/people/boss-portrait.png?url';

type Row =
  | { kind: 'me'; id: string; text: string }
  | { kind: 'boss'; id: string; text: string }
  | { kind: 'steps'; id: string; tools: string[] };

function toRows(items: HistoryItem[]): Row[] {
  const rows: Row[] = [];
  for (const it of items) {
    if (it.kind === 'user') rows.push({ kind: 'me', id: it.id, text: it.text });
    else if (it.kind === 'assistant') {
      if (it.text.trim()) rows.push({ kind: 'boss', id: it.id, text: it.text });
    } else if (it.kind === 'tool') {
      const last = rows[rows.length - 1];
      const name = it.text.split(/[\s(:]/)[0] || 'tool';
      if (last && last.kind === 'steps') last.tools.push(name);
      else rows.push({ kind: 'steps', id: it.id, tools: [name] });
    }
  }
  return rows;
}

export function BossChat({ agent }: { agent: Agent }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const page = await window.cth.historyPage({ agentId: agent.id, limit: 150 });
        if (!alive) return;
        if (!page.ok) { setUnavailable(page.reason === 'unsupported-provider'); setRows([]); return; }
        setUnavailable(false);
        setRows(toRows(page.items));
      } catch { /* keep the last good rows */ }
    };
    void load();
    const timer = window.setInterval(load, 2500);
    return () => { alive = false; window.clearInterval(timer); };
  }, [agent.id]);

  useEffect(() => {
    const el = logRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [rows]);

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div
        ref={logRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        {unavailable && (
          <p style={{ margin: 'auto', textAlign: 'center', fontSize: 13, color: 'var(--cth-ink-500)' }}>
            The chat view works with Claude Code and Codex. Use the Terminal tab for this engine.
          </p>
        )}
        {!unavailable && rows.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <img src={bossPortraitUrl} alt="" style={{ width: 56, height: 56, objectFit: 'contain' }} />
            <p style={{ margin: 0, fontSize: 14, color: 'var(--cth-ink-700)', maxWidth: 260 }}>
              Tell me what to build. I&apos;ll call the workers it needs and keep you posted here.
            </p>
          </div>
        )}
        {rows.map((r) => r.kind === 'me' ? (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ ...BUBBLE, background: 'var(--cth-lemon-soft, #ffe3a1)', color: '#1A1320', border: 0, borderRadius: '10px 10px 2px 10px' }}>{r.text}</div>
          </div>
        ) : r.kind === 'boss' ? (
          <div key={r.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <img src={bossPortraitUrl} alt="Boss" style={{ width: 30, height: 30, objectFit: 'contain', flexShrink: 0 }} />
            <div style={BUBBLE}>{r.text}</div>
          </div>
        ) : (
          <div key={r.id} style={{ marginLeft: 38, fontFamily: 'var(--cth-font-mono)', fontSize: 11, color: 'var(--cth-ink-500)' }}>
            <span style={{ color: 'var(--cth-lemon)' }}>●</span> {summarize(r.tools)}
          </div>
        ))}
      </div>
      <div style={{ flexShrink: 0, borderTop: '2px solid var(--cth-lemon)', background: 'var(--cth-cream-100)' }}>
        <MessageQueueComposer agent={agent} />
      </div>
    </div>
  );
}

function summarize(tools: string[]): string {
  const counts = new Map<string, number>();
  for (const t of tools) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([t, n]) => (n > 1 ? `${t} ×${n}` : t)).join(' · ');
}

const BUBBLE: React.CSSProperties = {
  maxWidth: '85%', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
  background: 'var(--cth-cream-50)', color: 'var(--cth-ink-900)', border: '1.5px solid var(--cth-cream-300)',
  borderRadius: '10px 10px 10px 2px', padding: '9px 11px', fontSize: 13, lineHeight: '19px',
  fontFamily: 'var(--cth-font-ui)'
};
