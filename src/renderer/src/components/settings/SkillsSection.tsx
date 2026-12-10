/**
 * SkillFloor HQ: Settings > Skills. One pixel key per skill: green ON, red OFF.
 * Saved for this office only (main/officeSkills.ts); a change reaches each
 * worker at its next start.
 */
import { useEffect, useMemo, useState } from 'react';
import type { OfficeSkillGroup, OfficeSkillRow } from '@shared/officeSkills';

const GROUPS: Array<{ group: OfficeSkillGroup; title: string; blurb: string }> = [
  { group: 'recommended', title: 'Recommended', blurb: 'On for every new project.' },
  { group: 'optional', title: 'Optional', blurb: 'Off until you turn them on.' },
  { group: 'own', title: 'Your own', blurb: 'Skills already on this computer. On unless you turn them off.' },
  { group: 'plugins', title: 'From your plugins', blurb: 'Skills inside your Claude Code plugins.' }
];

const COUNT: React.CSSProperties = {
  fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 13, background: 'var(--sf-tab-workers, #e8e2f6)',
  boxShadow: '0 0 0 2px var(--sf-line)', padding: '0 7px', marginLeft: 8, color: 'var(--cth-ink-900)'
};
const ROW: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px',
  background: 'var(--cth-paper-100)', boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)'
};
const TITLE: React.CSSProperties = { fontFamily: 'var(--sf-font-title)', fontSize: 17, fontWeight: 900, color: 'var(--cth-ink-900)' };
const SMALL: React.CSSProperties = { fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink-700)' };

/** The pixel ON/OFF key: a chunky cap on a lilac base, pressed down while clicked. */
export function PixelKey({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label?: string; disabled?: boolean }) {
  return (
    <button type="button" className={`sf-key ${on ? 'sf-key-on' : 'sf-key-off'}`} onClick={onClick} disabled={disabled}
      aria-pressed={on} aria-label={label ? `${label}: ${on ? 'on' : 'off'}` : (on ? 'On' : 'Off')}>
      <span className="sf-key-cap">{on ? 'ON' : 'OFF'}</span>
    </button>
  );
}

export function SkillsSection() {
  const [rows, setRows] = useState<OfficeSkillRow[] | null>(null);
  const [adding, setAdding] = useState(false);
  const load = () => { void window.cth.officeSkills.list().then(setRows, () => setRows([])); };
  useEffect(load, []);

  const flip = (r: OfficeSkillRow) => {
    setRows((cur) => cur?.map((x) => (x.id === r.id ? { ...x, on: !r.on } : x)) ?? cur); // show it at once
    void window.cth.officeSkills.set(r.id, !r.on).then(setRows);
  };
  const recommended = () => { void window.cth.officeSkills.reset().then(setRows); };

  if (!rows) return <div style={{ fontSize: 14 }}>Loading skills…</div>;
  const onCount = rows.filter((r) => r.on).length;
  const row = (r: OfficeSkillRow) => (
    <div key={r.id} style={ROW}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--sf-font-title)', fontSize: 15, fontWeight: 800, color: 'var(--cth-ink-900)' }}>{r.name}</div>
        <div style={{ ...SMALL, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {r.addedElsewhere ? 'Added in another project. ' : ''}{r.description}
        </div>
      </div>
      <PixelKey on={r.on} label={r.name} onClick={() => flip(r)} />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <div style={{ fontFamily: 'var(--sf-font-title)', fontSize: 18, fontWeight: 900, color: 'var(--cth-ink-900)' }}>{onCount} of {rows.length} skills on</div>
          <div style={{ ...SMALL, marginTop: 2 }}>
            Skills only use tokens when a worker uses them. Turn off the ones you don't need.
            Only this project changes, from each worker's next start.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingBottom: 4 }}>
          <button type="button" className="sf-memory-key sf-lift" onClick={() => setAdding(true)}>+ Add skill</button>
          <button type="button" className="sf-key-wide" onClick={recommended}>Use recommended</button>
        </div>
      </div>

      {GROUPS.map(({ group, title, blurb }) => {
        const list = rows.filter((r) => r.group === group);
        if (list.length === 0 && group !== 'own') return null;
        const head = (
          <>
            <div style={TITLE}>{title}<span style={COUNT}>{list.length}</span></div>
            <div style={{ ...SMALL, marginTop: -2 }}>
              {list.length === 0 ? <>You have no skills of your own yet. Use <b>+ Add skill</b> to add one.</> : blurb}
            </div>
          </>
        );
        if (group !== 'plugins') {
          return <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{head}{list.map(row)}</div>;
        }
        // Plugins can hold dozens of skills: one fold per plugin.
        const byPlugin = new Map<string, OfficeSkillRow[]>();
        for (const r of list) { const p = r.call!.split(':')[0]; byPlugin.set(p, [...(byPlugin.get(p) ?? []), r]); }
        return (
          <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {head}
            {[...byPlugin].map(([plugin, items]) => (
              <details key={plugin} style={{ boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)', background: 'var(--cth-cream-100)' }}>
                <summary style={{ cursor: 'pointer', padding: '8px 10px', fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 15, color: 'var(--cth-ink-900)' }}>
                  {plugin} <span style={{ ...SMALL, fontFamily: 'var(--cth-font-ui)', fontWeight: 600 }}>· {items.filter((r) => r.on).length} of {items.length} on</span>
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0 8px 8px' }}>{items.map(row)}</div>
              </details>
            ))}
          </div>
        );
      })}
      {adding && <AddSkillDialog onClose={() => setAdding(false)} onAdded={(list) => { if (list) setRows(list); else load(); }} />}
    </div>
  );
}

type Found = { name: string; description: string; detail: string; add: () => Promise<{ ok: boolean; error?: string; folder?: string }> };
type CatalogItem = { name: string; description: string; url: string; owner: string };

/** "+ Add skill": from a folder, from a link, or browse the known list. */
function AddSkillDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (rows?: OfficeSkillRow[]) => void }) {
  const [way, setWay] = useState<'folder' | 'link' | 'browse'>('folder');
  const [link, setLink] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [catalog, setCatalog] = useState<CatalogItem[] | null>(null);
  const [q, setQ] = useState('');

  const viaInstall = (url: string, name: string) => async () => {
    const r = await window.cth.skillsInstall(url, name);
    if (!r.ok) return { ok: false, error: r.error };
    const folder = r.path.split(/[\\/]/).pop() ?? '';
    onAdded(await window.cth.officeSkills.addedHere(folder));
    return { ok: true };
  };

  const pick = (w: typeof way) => { setWay(w); setFound(null); setMsg(''); if (w === 'browse' && !catalog) void window.cth.skillsCatalog().then((c) => setCatalog(c.skills), () => setCatalog([])); };
  const pickFolder = async () => {
    setMsg('');
    const r = await window.cth.officeSkills.pickFolder();
    if (!r.ok) { setMsg(r.error); return; }
    setFound({ name: r.name, description: r.description, detail: `${r.files} files, ${Math.max(1, Math.round(r.bytes / 1024))} KB.`,
      add: async () => { const a = await window.cth.officeSkills.addPicked(); if (a.ok) onAdded(); return a; } });
  };
  const useLink = () => {
    const url = link.trim();
    const m = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+(\/tree\/[^\s]+)?\/?$/.exec(url);
    if (!m) { setMsg('Paste a GitHub link to a skill folder, like https://github.com/owner/repo/tree/main/skills/name'); return; }
    const name = url.replace(/\/$/, '').split('/').pop() ?? '';
    setMsg('');
    setFound({ name, description: 'From ' + url.replace('https://github.com/', ''), detail: 'Downloaded from GitHub when you add it.', add: viaInstall(url, name) });
  };
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (catalog ?? []).filter((c) => !k || c.name.toLowerCase().includes(k) || c.description.toLowerCase().includes(k)).slice(0, 40);
  }, [catalog, q]);

  const add = async () => {
    if (!found) return;
    setBusy(true); setMsg('');
    try {
      const r = await found.add();
      if (r.ok) onClose(); else setMsg(r.error ?? 'Could not add that skill.');
    } finally { setBusy(false); }
  };

  const WAYS = [
    { id: 'folder' as const, icon: '📁', title: 'From a folder', text: 'Pick a skill folder on this computer.' },
    { id: 'link' as const, icon: '🔗', title: 'From a link', text: 'Paste a GitHub link to a skill.' },
    { id: 'browse' as const, icon: '🔎', title: 'Browse', text: 'Pick from the list of known skills.' }
  ];
  return (
    <div role="dialog" aria-label="Add a skill" onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(20,16,28,0.45)', display: 'grid', placeItems: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: 'min(560px, calc(100vw - 40px))', maxHeight: '86vh', display: 'flex', flexDirection: 'column',
        background: 'var(--cth-paper-100)', boxShadow: '0 0 0 2px var(--sf-line), 6px 6px 0 2px var(--sf-line)'
      }}>
        <div style={{ ...TITLE, padding: '10px 14px', background: 'var(--cth-cream-200)', boxShadow: 'inset 0 -2px 0 var(--sf-line)', display: 'flex' }}>
          <span style={{ flex: 1 }}>Add a skill to this project</span>
          <button type="button" aria-label="Close" onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--cth-ink-900)' }}>✕</button>
        </div>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
          {WAYS.map((w) => (
            <div key={w.id} onClick={() => pick(w.id)} style={{
              display: 'flex', gap: 10, alignItems: 'flex-start', padding: 10, cursor: 'pointer',
              background: way === w.id ? 'var(--cth-mint-light)' : 'transparent',
              boxShadow: way === w.id ? '0 0 0 2px var(--sf-line)' : 'inset 0 0 0 1px var(--cth-ink-300)'
            }}>
              <div style={{ width: 34, height: 34, flexShrink: 0, display: 'grid', placeItems: 'center', fontSize: 18, background: '#f3e4bc', boxShadow: '0 0 0 2px var(--sf-line)' }}>{w.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 15, color: 'var(--cth-ink-900)' }}>{w.title}</div>
                <div style={SMALL}>{w.text}</div>
                {way === 'folder' && w.id === 'folder' && (
                  <button type="button" className="sf-chip-btn sf-lift" style={{ marginTop: 8 }} onClick={(e) => { e.stopPropagation(); void pickFolder(); }}>Pick a folder…</button>
                )}
                {way === 'link' && w.id === 'link' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                    <input className="cth-input sf-compose" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/…/skills/name"
                      onKeyDown={(e) => { if (e.key === 'Enter') useLink(); }}
                      style={{ flex: 1, minWidth: 0, padding: '6px 8px', fontSize: 13, background: 'var(--cth-paper-100)', color: 'var(--cth-ink-900)', border: 'none', outline: 'none' }} />
                    <button type="button" className="sf-chip-btn sf-lift" onClick={useLink}>Check</button>
                  </div>
                )}
                {way === 'browse' && w.id === 'browse' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                    <input className="cth-input sf-compose" value={q} onChange={(e) => setQ(e.target.value)} placeholder={catalog ? `Search ${catalog.length} skills` : 'Loading the list…'}
                      style={{ padding: '6px 8px', fontSize: 13, background: 'var(--cth-paper-100)', color: 'var(--cth-ink-900)', border: 'none', outline: 'none' }} />
                    <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {shown.map((c) => (
                        <button key={c.url} type="button" onClick={() => setFound({ name: c.name, description: c.description, detail: `By ${c.owner}.`, add: viaInstall(c.url, c.name) })}
                          style={{ textAlign: 'left', border: 'none', cursor: 'pointer', padding: '6px 8px', background: found?.name === c.name ? 'var(--cth-lemon-light)' : 'var(--cth-paper-100)', boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)', color: 'var(--cth-ink-900)' }}>
                          <b style={{ fontFamily: 'var(--sf-font-title)' }}>{c.name}</b> <span style={SMALL}>{c.description}</span>
                        </button>
                      ))}
                      {catalog && shown.length === 0 && <div style={SMALL}>No skill matches that.</div>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {found && (
            <div style={{ padding: 10, background: 'var(--cth-cream-100)', boxShadow: '0 0 0 2px var(--sf-line)' }}>
              <div style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 15, color: 'var(--cth-ink-900)' }}>Found: {found.name}</div>
              <div style={SMALL}>{found.description.replace(/[.\s]*$/, '.')} {found.detail}</div>
            </div>
          )}
          {msg && <div style={{ ...SMALL, color: 'var(--cth-coral-dark, #a3323f)' }}>{msg}</div>}
          <div style={{ fontSize: 13, color: '#5a400a', background: '#f3e4bc', boxShadow: 'inset 0 0 0 1px #dcab3c', padding: '7px 10px' }}>
            Only add skills you trust. Workers follow what a skill tells them.
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', paddingBottom: 4 }}>
            <button type="button" className="sf-chip-btn sf-lift" onClick={onClose}>Cancel</button>
            <button type="button" className="sf-send sf-lift" onClick={() => void add()} disabled={!found || busy}>{busy ? 'Adding…' : 'Add to this project'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
