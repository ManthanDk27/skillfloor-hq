/* SkillFloor HQ: Boss chat. The Boss's real conversation, read from his CLI's
   own transcript (read only), shown as chat bubbles. Tool calls between two
   messages fold into one quiet "steps" line. The message box is the queue
   composer, so a message typed here goes in exactly as the terminal's would. */
import { useEffect, useRef, useState } from 'react';
import type { Agent } from '@/store/store';
import type { HistoryItem } from '@shared/history';
import { MessageQueueComposer } from './MessageQueueComposer';
import { MarkdownPreview } from '@/markdown/MarkdownPreview';
import { isInboxNudge, isStartupMessage } from '@shared/hiveNudge';
import { useStore } from '@/store/store';
import bossPortraitUrl from '@/assets/people/boss-portrait.png?url';

type Row =
  | { kind: 'me'; id: string; text: string }
  | { kind: 'boss'; id: string; text: string }
  | { kind: 'steps'; id: string; tools: string[] }
  | { kind: 'note'; id: string; notes: Note[] };

/** SkillFloor: one message the app passed to the Boss from a worker. */
type Note = { from: string; act: string; subject: string };

/** Read the worker messages out of an app-made inbox note (never shown raw). */
function notesOf(text: string): Note[] {
  const out: Note[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const field = (k: string) => new RegExp(`^${k}: (.*)$`, 'm').exec(block)?.[1]?.trim() ?? '';
    const from = field('from');
    if (from) out.push({ from, act: field('type').replace(/\s*\(.*\)$/, ''), subject: field('subject') });
  }
  return out;
}

function toRows(items: HistoryItem[]): Row[] {
  const rows: Row[] = [];
  for (const it of items) {
    // App-made startup messages (and the old orientation) are not the person's words.
    if (it.kind === 'user' && (isStartupMessage(it.text) || it.text.trimStart().startsWith("You're online as Michael"))) continue;
    if (it.kind === 'user' && isInboxNudge(it.text)) rows.push({ kind: 'note', id: it.id, notes: notesOf(it.text) });
    else if (it.kind === 'user') rows.push({ kind: 'me', id: it.id, text: it.text });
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
  const people = useStore((s) => s.agents);
  const gone = useStore((s) => s.archivedAgents);
  const nameOf = (id: string) =>
    [...people, ...gone].find((a) => a.id === id)?.name ?? (id === 'user' ? 'You' : id.replace(/^worker-/, ''));
  const [rows, setRows] = useState<Row[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [project, setProject] = useState<string>();
  useEffect(() => {
    void window.cth.projects.list().then((l) => {
      const here = l.projects.find((p) => l.current && p.home.toLowerCase() === l.current.toLowerCase());
      setProject(here?.name);
    }).catch(() => undefined);
  }, []);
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
              {project ? <>Hi! I&apos;m the Boss of <b>{project}</b>. </> : null}Tell me what to build. I&apos;ll call the workers it needs and keep you posted here.
            </p>
          </div>
        )}
        {rows.map((r) => r.kind === 'me' ? (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ maxWidth: '85%', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 14, color: 'var(--cth-ink-900)', marginBottom: 4 }}>You</div>
              <div style={{ ...BUBBLE, maxWidth: '100%', background: 'var(--cth-mint-light)' }}>{r.text}</div>
            </div>
          </div>
        ) : r.kind === 'boss' ? (
          <div key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <img src={bossPortraitUrl} alt="Boss" style={{ width: 36, height: 36, objectFit: 'contain', flexShrink: 0, background: 'var(--cth-lemon-light, #f3e4bc)', boxShadow: '0 0 0 2px var(--sf-line)', marginTop: 20 }} />
            <div style={{ maxWidth: '85%', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 14, color: 'var(--cth-ink-900)', marginBottom: 4 }}>Boss</div>
              <div style={{ ...BUBBLE, maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'break-word', overflowX: 'auto' }}><MarkdownPreview source={r.text} variant="card" /></div>
            </div>
          </div>
        ) : r.kind === 'note' ? (
          <div key={r.id} style={{ marginLeft: 46, display: 'flex', flexDirection: 'column', gap: 3 }}>
            {r.notes.map((n, i) => (
              <div key={i} style={{ fontSize: 12, color: 'var(--cth-ink-700)' }}>
                📨 <b>{nameOf(n.from)}</b> {ACT_WORDS[n.act] ?? 'sent a note'}{n.subject ? `: ${n.subject}` : ''}
              </div>
            ))}
          </div>
        ) : (
          <div key={r.id} style={{ marginLeft: 46 }}>
            <span style={{
              display: 'inline-block', fontFamily: 'var(--sf-font-title)', fontWeight: 800, fontSize: 12.5, color: 'var(--cth-ink-900)',
              background: 'var(--sf-tab-workers)', boxShadow: '0 0 0 2px var(--sf-line)', padding: '1px 8px'
            }}>{summarize(r.tools)}</span>
          </div>
        ))}
      </div>
      <div style={{ flexShrink: 0, background: 'var(--cth-cream-50)' }}>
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

/** Worker message types, in plain words. */
const ACT_WORDS: Record<string, string> = {
  done: 'reported done', request: 'asked for something', inform: 'sent an update',
  question: 'asked a question', blocked: 'is stuck', reply: 'replied'
};

const BUBBLE: React.CSSProperties = {
  // SkillFloor HQ: pixel bubbles, a dark edge and a small hard shadow, like the Skills keys.
  maxWidth: '85%', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
  background: 'var(--cth-paper-100)', color: 'var(--cth-ink-900)', border: '2px solid var(--sf-line)',
  boxShadow: '3px 3px 0 var(--sf-line)', borderRadius: 0, padding: '9px 12px', fontSize: 14, lineHeight: '21px',
  fontFamily: 'var(--cth-font-ui)'
};
