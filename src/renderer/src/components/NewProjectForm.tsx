/* SkillFloor HQ: start a project from scratch. The person types a name; the
   app makes the folder, can turn on change history (git), and registers it. */
import { useEffect, useState, type CSSProperties } from 'react';
import type { HarnessConfig } from '@/store/config';

export interface NewProjectFormProps {
  onCreated: (path: string, config: HarnessConfig) => void;
  onCancel?: () => void;
  /** Label of the main button. */
  createLabel?: string;
  /** SkillFloor HQ: make the project its own office and open it (the app restarts). */
  office?: boolean;
}

export function NewProjectForm({ onCreated, onCancel, createLabel = 'Create project', office = false }: NewProjectFormProps) {
  const [name, setName] = useState('');
  const [parent, setParent] = useState('');
  const [git, setGit] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let alive = true;
    void window.cth.projectDefaultParent().then((p) => { if (alive) setParent(p); });
    return () => { alive = false; };
  }, []);

  const cleanName = name.trim().replace(/\s+/g, '-');
  const sep = parent.includes('\\') ? '\\' : '/';

  const changePlace = async () => {
    const res = await window.cth.chooseFolder();
    if (res.ok) setParent(res.path);
  };

  const create = async () => {
    if (!cleanName) { setError('Give the project a name.'); return; }
    setBusy(true); setError(undefined);
    if (office) {
      // On success the app restarts on the new project, so only a failure comes back.
      const made = await window.cth.projects.create({ name: cleanName, git });
      setBusy(false);
      if (!made.ok) setError(made.error ?? 'Could not make the project.');
      return;
    }
    const res = await window.cth.createProject({ name: cleanName, parent, git });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onCreated(res.path, res.config);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 13, color: 'var(--cth-ink-500)' }}>Project name</span>
        <input
          autoFocus
          value={name}
          placeholder="shop-website"
          onChange={(e) => { setName(e.target.value); setError(undefined); }}
          onKeyDown={(e) => { if (e.key === 'Enter') void create(); }}
          style={INPUT}
        />
      </label>
      {!office && <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <code style={{ fontFamily: 'var(--cth-font-mono)', fontSize: 12, color: 'var(--cth-ink-500)', wordBreak: 'break-all' }}>
          {parent}{cleanName ? `${sep}${cleanName}` : ''}
        </code>
        <button type="button" onClick={changePlace} style={LINK}>Change place</button>
      </div>}
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, color: 'var(--cth-ink-900)' }}>
        <input type="checkbox" checked={git} onChange={() => setGit(!git)} style={{ accentColor: 'var(--cth-lemon)' }} />
        Keep a history of changes (git), so you can undo anything
      </label>
      {error && <div role="alert" style={{ color: 'var(--cth-status-blocked)', fontSize: 13 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        {onCancel && <button type="button" onClick={onCancel} style={GHOST} disabled={busy}>Cancel</button>}
        <button type="button" onClick={create} style={{ ...PRIMARY, opacity: busy || !cleanName ? 0.45 : 1, cursor: busy || !cleanName ? 'default' : 'pointer' }} disabled={busy || !cleanName}>
          {busy ? (office ? 'Opening the new project…' : 'Making the folder…') : createLabel}
        </button>
      </div>
    </div>
  );
}

const INPUT: CSSProperties = {
  background: 'var(--cth-paper-100)', border: '2px solid var(--cth-cream-300)', borderRadius: 6,
  color: 'var(--cth-ink-900)', padding: '10px 12px', fontFamily: 'var(--cth-font-ui)', fontSize: 15, outline: 'none'
};
const LINK: CSSProperties = {
  background: 'transparent', border: 0, padding: 0, color: 'var(--cth-sky)',
  fontFamily: 'var(--cth-font-ui)', fontSize: 13, cursor: 'pointer', textDecoration: 'underline'
};
export const PRIMARY: CSSProperties = {
  background: 'var(--cth-lemon)', color: 'var(--cth-on-accent)', border: 0, borderRadius: 6,
  padding: '10px 16px', fontFamily: 'var(--cth-font-ui)', fontWeight: 700, fontSize: 14, cursor: 'pointer'
};
export const GHOST: CSSProperties = {
  background: 'transparent', color: 'var(--cth-ink-900)', border: '2px solid var(--cth-cream-300)',
  borderRadius: 6, padding: '8px 14px', fontFamily: 'var(--cth-font-ui)', fontWeight: 600, fontSize: 14, cursor: 'pointer'
};
