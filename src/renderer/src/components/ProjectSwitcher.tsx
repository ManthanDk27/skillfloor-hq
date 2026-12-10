/* SkillFloor HQ: the project button in the middle of the top bar. Each project is its
   own office (its own Boss chat, tasks, workers, memory and skills). The list shows the
   projects still in progress; picking one stops this office and opens that one. */
import { PixelIcon } from './PixelIcon';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '@/store/store';

type Project = { name: string; home: string; folder: string; finished?: boolean };
const same = (a: string, b: string | null): boolean => !!b && a.replace(/[\\/]+$/, '').toLowerCase() === b.replace(/[\\/]+$/, '').toLowerCase();

export function ProjectSwitcher({ fallbackName, onNewProject }: { fallbackName?: string; onNewProject: () => void }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<{ current: string | null; projects: Project[] }>({ current: null, projects: [] });
  const [confirm, setConfirm] = useState<Project | null>(null);
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const busy = useStore((s) => s.agents.filter((a) => a.status === 'working').length);
  const box = useRef<HTMLDivElement>(null);

  const load = (): void => { void window.cth.projects.list().then(setList); };
  useEffect(load, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent): void => { if (!box.current?.contains(e.target as Node)) { setOpen(false); setConfirm(null); } };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  const current = list.projects.find((p) => same(p.home, list.current));
  const name = current?.name ?? fallbackName;
  const active = list.projects.filter((p) => !p.finished);

  const go = async (p: Project): Promise<void> => {
    setSwitching(p.name); setError(undefined);
    const res = await window.cth.projects.switchTo(p.home); // the app restarts on success
    if (!res.ok) { setSwitching(null); setError(res.error ?? 'Could not switch.'); }
  };
  const pick = (p: Project): void => {
    if (same(p.home, list.current)) { setOpen(false); return; }
    if (busy > 0) setConfirm(p); else void go(p);
  };
  const finish = async (p: Project): Promise<void> => { await window.cth.projects.setFinished(p.home, true); load(); };

  if (!name) return null;
  return (
    <div ref={box} className="cth-titlebar-nodrag" style={{ marginLeft: 'auto', position: 'relative' }}>
      <button
        type="button"
        title={current?.folder || undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { if (!open) load(); setOpen(!open); setConfirm(null); }}
        style={PILL}
      >
        <PixelIcon name="folder" color="var(--sf-icon-gold)" />
        <span style={{ color: 'var(--cth-ink-500)', fontWeight: 600 }}>Project</span>
        <span style={{ fontFamily: 'var(--sf-font-title)', color: 'var(--cth-ink-900)', fontWeight: 900, fontSize: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
        <span aria-hidden style={{ fontSize: 11, color: 'var(--cth-ink-700)' }}>{'▾'}</span>
      </button>
      {open && (
        <div role="menu" style={MENU}>
          {switching ? (
            <div style={{ padding: '14px 12px', fontWeight: 700, color: 'var(--cth-ink-900)' }}>Stopping {name} and opening {switching}…</div>
          ) : confirm ? (
            <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ color: 'var(--cth-ink-900)', fontWeight: 700 }}>
                {busy === 1 ? '1 worker is' : `${busy} workers are`} busy in {name}.
              </div>
              <div style={{ color: 'var(--cth-ink-700)' }}>Stop them and switch to {confirm.name}? Their work so far is kept.</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setConfirm(null)} style={BTN}>Cancel</button>
                <button type="button" onClick={() => void go(confirm)} style={{ ...BTN, background: 'var(--cth-primary)', color: 'var(--cth-primary-text, #fff)', borderColor: 'var(--cth-primary)' }}>Stop and switch</button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ padding: '8px 12px 4px', fontSize: 12, color: 'var(--cth-ink-500)', fontWeight: 600 }}>Projects in progress</div>
              {active.map((p) => {
                const here = same(p.home, list.current);
                return (
                  <div key={p.home} className="sf-project-row" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 6px' }}>
                    <button type="button" role="menuitem" onClick={() => pick(p)} title={p.folder || p.home} style={{ ...ROW, fontWeight: here ? 800 : 600 }}>
                      <span aria-hidden style={{ width: 16, color: 'var(--cth-primary)' }}>{here ? '✓' : ''}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                      {here && <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--cth-ink-500)', fontWeight: 600 }}>open now</span>}
                    </button>
                    {!here && (
                      <button type="button" title={`Mark ${p.name} as finished: it leaves this list`} onClick={() => void finish(p)} style={{ ...BTN, padding: '2px 8px', fontSize: 11 }}>Finish</button>
                    )}
                  </div>
                );
              })}
              {error && <div role="alert" style={{ padding: '6px 12px', color: 'var(--cth-danger, #C0392B)', fontSize: 12 }}>{error}</div>}
              <div style={{ borderTop: '1px solid var(--cth-cream-300)', marginTop: 6, padding: 6 }}>
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onNewProject(); }} style={{ ...ROW, color: 'var(--cth-primary)', fontWeight: 700 }}>
                  <span aria-hidden style={{ width: 16 }}>+</span>New project
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

const PILL: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 8, maxWidth: 380, cursor: 'pointer', font: 'inherit',
  height: 32, padding: '0 12px', background: 'var(--cth-paper-100)',
  border: 'none', boxShadow: '0 0 0 2px var(--sf-line)'
};
const MENU: CSSProperties = {
  position: 'absolute', top: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
  minWidth: 280, maxHeight: 420, overflowY: 'auto', padding: '4px 0', borderRadius: 10,
  background: 'var(--cth-paper-100)', border: '2px solid var(--cth-ink-900)', boxShadow: '0 6px 18px rgba(0,0,0,0.22)', fontSize: 14
};
const ROW: CSSProperties = {
  flex: 1, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, padding: '8px 6px', border: 'none', borderRadius: 6,
  background: 'transparent', color: 'var(--cth-ink-900)', cursor: 'pointer', font: 'inherit', textAlign: 'left'
};
const BTN: CSSProperties = {
  padding: '5px 12px', borderRadius: 6, border: '1.5px solid var(--cth-ink-300)', background: 'var(--cth-cream-100)',
  color: 'var(--cth-ink-900)', cursor: 'pointer', font: 'inherit', fontWeight: 600
};
