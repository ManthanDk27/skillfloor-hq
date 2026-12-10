/* SkillFloor HQ: Results. What the office has made so far: the current
   project's progress (done, working now, waiting), every file in its folder with
   who made it and whether the Manager passed it, and once every card is done,
   a button that opens the finished product (a web page on 127.0.0.1, or a
   script's output). Earlier projects are listed below.

   A project is the text before ":" in a task card's title ("recheck-test: HTML
   file"); the Boss names his cards that way, and the folder of the same name in
   the office folder holds its files. */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useStore, type Agent } from '@/store/store';
import { parseTasks, type HiveTask } from './TasksKanban';

/** A file of a project: its name, its path inside `base`, and the folder that holds the project. */
type FileRow = { name: string; rel: string; base: string };
type Project = { key: string; tasks: HiveTask[]; started: number };

const projectOf = (t: HiveTask): string => {
  const i = t.title.indexOf(':');
  return i > 0 ? t.title.slice(0, i).trim() : 'Other jobs';
};
const timeOf = (t: HiveTask): number => Date.parse(t.createdAt) || 0;
const isReview = (t: HiveTask): boolean => /review|manag/i.test(t.title) || /review|manag/i.test(t.assignee ?? '');
const ago = (ms: number): string => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};
const WEB = /\.html?$/i;
const RUN = /\.(py|js|mjs)$/i;

export function ResultsTab({ agent }: { agent: Agent }) {
  const people = useStore((s) => s.agents);
  const gone = useStore((s) => s.archivedAgents);
  const openFileInIde = useStore((s) => s.openFileInIde);
  // The office folder: the Boss's, whichever agent the panel shows.
  const root = people.find((a) => a.isGod)?.cwd ?? agent.cwd;
  // SkillFloor: a project sits in the office folder or in <hive>/projects
  // (where the Boss and New project make them); look in both.
  const bases = useMemo(() => {
    const home = window.cth.harnessHomeSync?.();
    const hiveProjects = home ? `${home.replace(/[\\/]+$/, '')}/hive/projects` : null;
    return hiveProjects ? [root, hiveProjects] : [root];
  }, [root]);
  const [baseOf, setBaseOf] = useState<Record<string, string>>({});
  const [tasks, setTasks] = useState<HiveTask[]>([]);
  const [files, setFiles] = useState<Record<string, FileRow[]>>({});
  const [ran, setRan] = useState<{ name: string; output: string } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try { const t = parseTasks(await window.cth.hiveTasks()); if (alive) setTasks(t); } catch { /* keep last */ }
    };
    void load();
    const iv = window.setInterval(load, 3000);
    return () => { alive = false; window.clearInterval(iv); };
  }, []);

  const projects = useMemo<Project[]>(() => {
    const by = new Map<string, HiveTask[]>();
    for (const t of tasks) { const k = projectOf(t); by.set(k, [...(by.get(k) ?? []), t]); }
    return [...by].map(([key, ts]) => ({ key, tasks: ts, started: Math.min(...ts.map(timeOf)) }))
      .sort((a, b) => Math.max(...b.tasks.map(timeOf)) - Math.max(...a.tasks.map(timeOf)));
  }, [tasks]);
  const current = projects[0];

  // The files in each project's folder (one level, plus one level of sub folders).
  useEffect(() => {
    let alive = true;
    const keys = projects.slice(0, 6).map((p) => p.key).filter((k) => k !== 'Other jobs');
    void (async () => {
      const next: Record<string, FileRow[]> = {};
      const bases_: Record<string, string> = {};
      for (const k of keys) {
        let top: Awaited<ReturnType<typeof window.cth.listDir>> | null = null;
        let base = root;
        for (const b of bases) {
          top = await window.cth.listDir(b, k).catch(() => null);
          if (top && top.ok) { base = b; break; }
        }
        if (!top || !top.ok) continue;
        bases_[k] = base;
        const rows: FileRow[] = [];
        for (const e of top.entries) {
          if (e.name.startsWith('.')) continue;
          if (!e.isDir) { rows.push({ name: e.name, rel: `${k}/${e.name}`, base }); continue; }
          const sub = await window.cth.listDir(base, `${k}/${e.name}`).catch(() => null);
          if (sub && sub.ok) for (const f of sub.entries) if (!f.isDir && !f.name.startsWith('.')) rows.push({ name: `${e.name}/${f.name}`, rel: `${k}/${e.name}/${f.name}`, base });
        }
        next[k] = rows.slice(0, 40);
      }
      if (alive) { setFiles(next); setBaseOf(bases_); }
    })();
    return () => { alive = false; };
  }, [projects, root, bases]);

  const nameOf = (id?: string): string =>
    !id ? 'Boss' : ([...people, ...gone].find((a) => a.id === id)?.name ?? id.replace(/^worker-/, ''));

  /** Who made a file: the card whose text names it. */
  const makerOf = (p: Project, f: FileRow): HiveTask | undefined => {
    // The card that names the file EARLIEST ("create x/style.css" beats a card
    // that only mentions style.css further on), its title first.
    const base = f.name.split('/').pop()!.toLowerCase();
    let best: HiveTask | undefined; let at = Infinity;
    for (const t of p.tasks) {
      if (isReview(t)) continue;
      const i = `${t.title}
${t.description ?? ''}
${t.result ?? ''}`.toLowerCase().indexOf(base);
      if (i >= 0 && i < at) { at = i; best = t; }
    }
    return best;
  };
  const reviewed = (p: Project): boolean => p.tasks.some((t) => isReview(t) && t.status === 'done' && !/fail/i.test(t.result ?? ''));

  const preview = async (f: FileRow) => {
    const r = await window.cth.previewOpen(f.base, f.rel);
    setNote(r.ok ? `Opened ${r.url}` : (r.error ?? 'Could not open the preview.'));
  };
  const run = async (f: FileRow) => {
    setRan({ name: f.name, output: 'Running…' });
    const r = await window.cth.previewRun(f.base, f.rel);
    setRan({ name: f.name, output: r.output });
  };
  const open = (f: FileRow) => openFileInIde(`${f.base.replace(/[\\/]+$/, '')}/${f.rel}`, undefined, f.base);
  const reveal = (base: string, rel: string) => { void window.cth.revealPath(`${base.replace(/[\\/]+$/, '')}/${rel}`); };

  if (!current) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--cth-ink-500)', fontSize: 14 }}>
        Nothing made yet. Give the Boss a job in Boss chat, and what the workers make shows up here.
      </div>
    );
  }

  const renderProject = (p: Project, big: boolean) => {
    const done = p.tasks.filter((t) => t.status === 'done').length;
    const working = p.tasks.filter((t) => t.status === 'doing').length;
    const waiting = p.tasks.filter((t) => t.status === 'todo' || t.status === 'blocked').length;
    const finished = done === p.tasks.length;
    const pf = files[p.key] ?? [];
    const main = pf.find((f) => /(^|\/)index\.html?$/i.test(f.name)) ?? pf.find((f) => WEB.test(f.name)) ?? pf.find((f) => RUN.test(f.name));
    const ok = reviewed(p);
    return (
      <div key={p.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={CARD}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <b style={{ fontSize: big ? 16 : 14 }}>{p.key}</b>
            <span style={MUTED}>· started {ago(p.started)}</span>
          </div>
          <div style={{ height: 10, background: 'var(--cth-ink-100)', borderRadius: 5, margin: '10px 0 6px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.round((done / p.tasks.length) * 100)}%`, background: '#5E8C6A' }} />
          </div>
          <div style={MUTED}>{done} of {p.tasks.length} jobs done</div>
          {big && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <Count n={done} label="done" color="#3E7A50" />
              <Count n={working} label="working now" color="#B9862A" />
              <Count n={waiting} label="waiting" color="#7B8C82" />
            </div>
          )}
        </div>

        {big && pf.length > 0 && <h3 style={H3}>What was made</h3>}
        {big && pf.map((f) => {
          const t = makerOf(p, f);
          const state = !t ? '' : t.status === 'done' ? (ok ? ' · checked by the Manager ✓' : ' · done') : ' · working on it…';
          return (
            <div key={f.rel} style={ROW}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
                <div style={{ ...MUTED, fontSize: 11 }}>{t ? nameOf(t.assignee) : 'in the project folder'}{state}</div>
              </div>
              {WEB.test(f.name) && <button style={BTN_MAIN} onClick={() => void preview(f)}>Preview</button>}
              {RUN.test(f.name) && <button style={BTN} onClick={() => void run(f)}>Run</button>}
              <button style={BTN} onClick={() => open(f)}>Open</button>
            </div>
          );
        })}

        {big && finished && (
          <div style={{ background: '#1E2B24', color: '#fff', borderRadius: 8, padding: 14 }}>
            <b style={{ fontSize: 15 }}>🎉 {p.key} is finished</b>
            <div style={{ fontSize: 12, color: '#B9CDBF', marginTop: 2 }}>
              {pf.length} file{pf.length === 1 ? '' : 's'}{ok ? ' · passed review' : ''}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {main && (
                <button style={{ ...BTN_MAIN, background: '#F1B53D', borderColor: '#F1B53D', color: '#1E2B24' }}
                  onClick={() => (WEB.test(main.name) ? void preview(main) : void run(main))}>
                  ▶ Open the finished product
                </button>
              )}
              <button style={{ ...BTN, background: 'transparent', color: '#fff', borderColor: '#F1B53D' }} onClick={() => reveal(baseOf[p.key] ?? root, p.key)}>Show in folder</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h3 style={H3}>This project</h3>
      {renderProject(current, true)}
      {note && <div style={{ ...MUTED, fontSize: 11 }}>{note}</div>}
      {ran && (
        <div style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '6px 10px', background: 'var(--cth-cream-100)', fontSize: 12 }}>
            <b style={{ flex: 1 }}>Output of {ran.name}</b>
            <button style={BTN} onClick={() => setRan(null)}>Close</button>
          </div>
          <pre style={{ margin: 0, padding: 10, maxHeight: 220, overflow: 'auto', background: '#121416', color: '#D8E6DA', fontSize: 12 }}>{ran.output}</pre>
        </div>
      )}
      {projects.length > 1 && <h3 style={{ ...H3, marginTop: 6 }}>Earlier projects</h3>}
      {projects.slice(1, 8).map((p) => renderProject(p, false))}
    </div>
  );
}

function Count({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <div style={{ flex: 1, background: 'var(--cth-cream-50)', border: '1px solid var(--cth-ink-100)', borderRadius: 6, padding: '6px 8px', fontSize: 12 }}>
      <b style={{ display: 'block', fontSize: 18, color }}>{n}</b>{label}
    </div>
  );
}

const CARD: CSSProperties = { background: 'var(--cth-paper-100)', border: '2px solid var(--cth-ink-100)', borderRadius: 8, padding: 12 };
const ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, background: 'var(--cth-paper-100)', border: '1px solid var(--cth-ink-100)', borderRadius: 8, padding: '8px 10px' };
const MUTED: CSSProperties = { color: '#6B8474', fontSize: 12 };
const H3: CSSProperties = { margin: 0, fontSize: 13, color: '#55705E', fontWeight: 700 };
const BTN: CSSProperties = { font: '600 12px var(--cth-font-ui)', border: '2px solid #5E8C6A', color: 'var(--cth-primary)', background: 'var(--cth-paper-100)', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', flexShrink: 0 };
const BTN_MAIN: CSSProperties = { ...BTN, background: '#5E8C6A', color: '#fff' };
