/* SkillFloor HQ: the Building screen. The tower on the left, one floor per AI
   tool on the right. A floor's lights are on while that tool has agents at desks. */
import { useEffect } from 'react';
import { useStore } from '@/store/store';
import { providerPreset, type AgentProvider } from '@shared/agentProvider';
import { ProviderLogo } from './ProviderLogo';
import towerUrl from '@/assets/building/tower.webp?url';

const BASE_FLOORS: AgentProvider[] = ['claude', 'codex', 'gemini'];
/** Where the four name plates sit on the tower picture, top to bottom (% of its height). */
const PLATES = [25.0, 40.6, 55.9, 71.0];
const SIGN: React.CSSProperties = {
  position: 'absolute', left: '50%', transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap',
  fontFamily: 'var(--cth-font-display)', pointerEvents: 'none'
};
/** Each tool's own brand colour for its logo. */
const BRAND: Partial<Record<AgentProvider, string>> = { claude: '#D97757', codex: '#10A37F', gemini: '#4285F4' };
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
        {/* SkillFloor: the tower with its name on the roof sign and each floor's
            name on its plate; a floor's plate glows while its workers are busy. */}
        <div style={{
          position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)',
          height: '92%', containerType: 'size', aspectRatio: '793 / 496'
        }}>
          <img src={towerUrl} alt="The tower, one floor per AI tool"
            style={{ height: '100%', width: '100%', objectFit: 'contain', display: 'block' }} />
          <div style={{ ...SIGN, top: '9.8%', fontSize: '3cqh', color: '#7A1E1E', letterSpacing: '.04em' }}>SkillFloor HQ</div>
          {PLATES.map((top, i) => {
            const f = i < 3 ? floors[2 - i] : null; // top plate is floor 3; the last plate is the lobby
            const name = f ? f.label.split(' · ')[0].replace(/ CLI$/, '') : 'Lobby';
            return (
              <div key={i} style={{
                ...SIGN, top: `${top}%`, fontSize: '1.25cqh', color: f && f.busy > 0 ? '#5A3A00' : '#3B3226',
                textShadow: f && f.busy > 0 ? '0 0 6px #FFD66B' : 'none'
              }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.5em' }}>
                  {f && <ProviderLogo provider={f.p} size="1.5cqh" color={BRAND[f.p] ?? '#3B3226'} />}
                  {name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <aside style={{
        background: 'var(--cth-cream-50)', borderLeft: '2px solid var(--cth-cream-300)',
        padding: '56px 22px 22px', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--cth-font-display)', fontSize: 12, color: 'var(--cth-ink-900)' }}>Floors</h2>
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
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ProviderLogo provider={f.p} size={20} color={BRAND[f.p] ?? 'var(--cth-ink-700)'} />
            <i style={{
              width: 14, height: 14, display: 'block',
              background: f.count > 0 ? 'var(--cth-lemon)' : 'var(--cth-cream-300)',
              boxShadow: f.busy > 0 ? '0 0 8px var(--cth-lemon)' : 'none',
              border: '2px solid var(--cth-cream-300)'
            }} />
            </span>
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
  display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 10, alignItems: 'center',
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
