/**
 * SkillFloor HQ: Settings > Skills. One pixel key per skill: green ON, red OFF.
 * Saved for this office only (main/officeSkills.ts); a change reaches each
 * worker at its next start.
 */
import { useEffect, useState } from 'react';
import type { OfficeSkillGroup, OfficeSkillRow } from '@shared/officeSkills';

const GROUPS: Array<{ group: OfficeSkillGroup; title: string; blurb: string }> = [
  { group: 'recommended', title: 'Recommended', blurb: 'On for every new project.' },
  { group: 'optional', title: 'Optional', blurb: 'Off until you turn them on.' },
  { group: 'own', title: 'Your own', blurb: 'Skills you installed for Claude Code on this computer.' }
];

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
  useEffect(() => { void window.cth.officeSkills.list().then(setRows, () => setRows([])); }, []);

  const flip = (r: OfficeSkillRow) => {
    setRows((cur) => cur?.map((x) => (x.id === r.id ? { ...x, on: !r.on } : x)) ?? cur); // show it at once
    void window.cth.officeSkills.set(r.id, !r.on).then(setRows);
  };
  const recommended = () => { void window.cth.officeSkills.reset().then(setRows); };

  if (!rows) return <div style={{ fontSize: 14 }}>Loading skills…</div>;
  const onCount = rows.filter((r) => r.on).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontFamily: 'var(--sf-font-title)', fontSize: 18, fontWeight: 900, color: 'var(--cth-ink-900)' }}>{onCount} of {rows.length} skills on</div>
          <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink-700)', marginTop: 2 }}>
            Skills only use tokens when a worker uses them. Turn off the ones you don't need.
            Only this project changes, from each worker's next start.
          </div>
        </div>
        <button type="button" className="sf-key-wide" onClick={recommended}>Use recommended</button>
      </div>

      {GROUPS.map(({ group, title, blurb }) => {
        const list = rows.filter((r) => r.group === group);
        if (list.length === 0) return null;
        return (
          <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontFamily: 'var(--sf-font-title)', fontSize: 17, fontWeight: 900, color: 'var(--cth-ink-900)' }}>{title}</div>
            <div style={{ fontSize: 13, color: 'var(--cth-ink-700)', marginTop: -4 }}>{blurb}</div>
            {list.map((r) => (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px',
                background: 'var(--cth-paper-100)', boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)'
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--sf-font-title)', fontSize: 15, fontWeight: 800, color: 'var(--cth-ink-900)' }}>{r.name}</div>
                  <div style={{
                    fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink-700)',
                    overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                  }}>{r.description}</div>
                </div>
                <PixelKey on={r.on} label={r.name} onClick={() => flip(r)} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
