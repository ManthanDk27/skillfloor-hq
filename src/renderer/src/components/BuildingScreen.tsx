/* SkillFloor HQ: the Building screen. The tower on the left, one floor per AI
   tool on the right. A floor's lights are on while that tool has agents at desks. */
import { useEffect } from 'react';
import { useStore } from '@/store/store';
import { providerPreset, type AgentProvider } from '@shared/agentProvider';
import towerUrl from '@/assets/building/tower.webp?url';

const BASE_FLOORS: AgentProvider[] = ['claude', 'codex', 'gemini'];
const BUSY = new Set(['thinking', 'working', 'compacting', 'typing', 'looping']);

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export interface BuildingScreenProps {
  onClose: () => void;
  onAddFloor: () => void;
  onOpenOtherOffice: () => void;
}

export function BuildingScreen({ onClose, onAddFloor, onOpenOtherOffice }: BuildingScreenProps) {
  const agents = useStore((s) => s.agents);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const providers = [...BASE_FLOORS];
  for (const a of agents) {
    const p = (a.provider ?? 'claude') as AgentProvider;
    if (!providers.includes(p)) providers.push(p);
  }
  const floors = providers.map((p) => {
    const here = agents.filter((a) => (a.provider ?? 'claude') === p);
    const busy = here.filter((a) => BUSY.has(a.status)).length;
    const tokens = here.reduce((n, a) => n + (a.contextTokens ?? 0), 0);
    const status = here.length === 0
      ? 'Lights off'
      : busy > 0
        ? `Working · ${here.length} at desks`
        : `${here.length} at desks, waiting`;
    return { p, label: providerPreset(p).label, count: here.length, busy, tokens, status };
  });
  const total = floors.reduce((n, f) => n + f.tokens, 0);

  return (
    <div
      role="dialog"
      aria-label="Building"
      style={{
        position: 'fixed', inset: 0, zIndex: 900,
        display: 'grid', gridTemplateColumns: '1fr 360px',
        background: 'linear-gradient(#22305c, var(--cth-cream-50) 75%)'
      }}
    >
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <img
          src={towerUrl}
          alt="The tower, one floor per AI tool"
          style={{
            position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)',
            height: '92%', width: 'auto', filter: 'brightness(.7) saturate(.9)'
          }}
        />
      </div>
      <aside style={{
        background: 'rgba(16, 21, 42, .65)', borderLeft: '2px solid var(--cth-cream-300)',
        padding: '56px 22px 22px', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--cth-font-display)', fontSize: 12, color: 'var(--cth-lemon)' }}>Floors</h2>
          <button onClick={onClose} style={GHOST}>Back to office</button>
        </div>
        {floors.map((f) => (
          <button
            key={f.p}
            onClick={f.count > 0 ? onClose : onAddFloor}
            style={{
              ...ROW,
              borderColor: f.busy > 0 ? 'var(--cth-lemon)' : 'transparent'
            }}
          >
            <i style={{
              width: 14, height: 14, display: 'block',
              background: f.count > 0 ? 'var(--cth-lemon)' : '#141a30',
              boxShadow: f.busy > 0 ? '0 0 8px var(--cth-lemon)' : 'none',
              border: '2px solid var(--cth-cream-300)'
            }} />
            <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
              {f.label}
              <small style={{ color: 'var(--cth-ink-500)', fontSize: 12 }}>{f.status}</small>
            </span>
            <span style={{ fontFamily: 'var(--cth-font-figures)', color: 'var(--cth-ink-700)' }}>{fmtTokens(f.tokens)}</span>
          </button>
        ))}
        <button onClick={onAddFloor} style={{ ...ROW, background: 'transparent', border: '2px dashed var(--cth-cream-300)', color: 'var(--cth-ink-500)' }}>
          <i />
          <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
            Empty floor
            <small style={{ fontSize: 12 }}>Pick a tool for this floor</small>
          </span>
          <span />
        </button>
        <button onClick={onAddFloor} style={PRIMARY}>Add a floor</button>
        <button onClick={onOpenOtherOffice} style={{ ...GHOST, alignSelf: 'flex-start' }}>Open another office folder</button>
        <div style={{
          marginTop: 'auto', display: 'flex', justifyContent: 'space-between', fontSize: 14,
          color: 'var(--cth-ink-500)', paddingTop: 10, borderTop: '2px solid var(--cth-cream-300)'
        }}>
          <span>Tokens in use now</span>
          <b style={{ color: 'var(--cth-ink-900)', fontFamily: 'var(--cth-font-figures)' }}>{fmtTokens(total)}</b>
        </div>
      </aside>
    </div>
  );
}

const ROW: React.CSSProperties = {
  display: 'grid', gridTemplateColumns: '14px 1fr auto', gap: 10, alignItems: 'center',
  padding: '10px 12px', borderRadius: 6, background: 'var(--cth-cream-200)',
  border: '2px solid transparent', color: 'var(--cth-ink-900)', fontSize: 14,
  fontFamily: 'var(--cth-font-ui)', cursor: 'pointer'
};
const PRIMARY: React.CSSProperties = {
  marginTop: 6, background: 'var(--cth-lemon)', color: 'var(--cth-on-accent)', border: 0,
  borderRadius: 6, padding: '10px 14px', fontFamily: 'var(--cth-font-ui)', fontWeight: 700,
  fontSize: 14, cursor: 'pointer'
};
const GHOST: React.CSSProperties = {
  background: 'transparent', color: 'var(--cth-ink-900)', border: '2px solid var(--cth-cream-300)',
  borderRadius: 6, padding: '6px 10px', fontFamily: 'var(--cth-font-ui)', fontWeight: 600,
  fontSize: 12, cursor: 'pointer'
};
