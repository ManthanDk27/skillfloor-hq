/**
 * PREREQUISITES — the external tools this app needs, and whether you have them.
 *
 * Several of the harness's best features are thin wrappers over tools that live
 * OUTSIDE the app bundle: mempalace for semantic memory, uv to install it, git
 * for worktrees, one CLI per agent engine. Every one of them degrades silently
 * when missing — which is the right runtime behaviour and a terrible diagnostic
 * one, because "off" and "broken" look identical from the floor. This page is the
 * single place that distinguishes them, and the only place that says what each
 * tool actually buys you.
 *
 * The primary action delegates rather than executes: installing software touches
 * the user's machine and can need a password, so the button SEEDS Michael's
 * dispatch box with an exact, verified-by-him contract instead of shelling out
 * from the renderer. The user still presses dispatch. That keeps a real
 * confirmation step in front of anything that writes outside the app.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { AppIcon } from './AppIcon';
import { useStore } from '@/store/store';
import { setupPrompt, type ToolStatus } from '../../../shared/toolCatalog';
import { PixelButton } from './PixelButton';
import { ToolVersionNotice } from './ToolVersionNotice';
import { BooCopied } from './season/Kit';

/** SkillFloor HQ: the only tools the app needs. */
const NEEDED = ['engine:claude', 'git'];

function StatusChip({ tool }: { tool: ToolStatus }) {
  const { t } = useTranslation();
  const ready = tool.found;
  return (
    <span style={{
      fontFamily: 'var(--cth-font-ui)', fontWeight: 700, fontSize: 13, letterSpacing: 0.5,
      padding: '2px 6px', flexShrink: 0, whiteSpace: 'nowrap',
      background: ready ? 'var(--cth-mint-light)' : 'var(--cth-cream-200)',
      boxShadow: `inset 0 0 0 1px ${ready ? 'var(--cth-mint)' : 'var(--cth-ink-300)'}`,
      color: 'var(--cth-ink-900)'
    }}>
      {ready ? t('setupPanel.statusReady') : tool.essential ? t('setupPanel.statusMissing') : t('setupPanel.statusNotSetUp')}
    </span>
  );
}

function ToolRow({ tool, onRan }: { tool: ToolStatus; onRan?: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [ran, setRan] = useState<string | null>(null);
  // SkillFloor HQ: Run opens a visible terminal with this tool's install (main/runInstall.ts).
  const run = () => {
    void window.cth.runToolInstall(tool.id).then((r) => {
      setRan(r.ok ? 'Running in a terminal window. This list checks again by itself.' : (r.error ?? 'Could not open a terminal. Use Copy instead.'));
      if (r.ok) onRan?.();
    });
  };
  const copy = () => {
    void navigator.clipboard.writeText(tool.installCommand).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 1200); },
      () => { /* clipboard denied — the text is on screen to select by hand */ }
    );
  };
  return (
    <div style={{
      padding: 10, display: 'flex', flexDirection: 'column', gap: 6,
      background: 'var(--cth-paper-100)', boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AppIcon id={tool.id} size={26} />
        <span style={{ fontFamily: 'var(--cth-font-ui)', fontWeight: 700, fontSize: 14, flex: 1, minWidth: 0 }}>
          {tool.label.charAt(0).toUpperCase() + tool.label.slice(1)}
        </span>
        {tool.essential && !tool.found && (
          <span style={{ fontSize: 10, color: 'var(--cth-ink-700)', flexShrink: 0 }}>{t('setupPanel.recommended')}</span>
        )}
        <StatusChip tool={tool} />
      </div>

      <div style={{ fontSize: 12, color: 'var(--cth-ink-700)', lineHeight: 1.5 }}>{tool.why}</div>

      {/* Found: show WHERE, so a "ready" claim is verifiable rather than trusted. */}
      {tool.found && tool.path && (
        <div style={{
          fontFamily: 'var(--cth-font-mono)', fontSize: 11, color: 'var(--cth-ink-700)',
          wordBreak: 'break-all'
        }}>
          {tool.path}{tool.detail ? ` · ${tool.detail}` : ''}
        </div>
      )}

      <ToolVersionNotice tool={tool} />

      {/* Missing WITH a scripted install: the exact command, one click to copy. */}
      {!tool.found && tool.installCommand && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <code style={{
            flex: 1, minWidth: 0, fontFamily: 'var(--cth-font-mono)', fontSize: 12,
            padding: '6px 8px', background: 'var(--cth-cream-100)',
            boxShadow: 'inset 0 0 0 2px var(--cth-ink-700)',
            color: 'var(--cth-ink-900)', overflowX: 'auto', whiteSpace: 'pre', alignSelf: 'center'
          }}>{tool.installCommand}</code>
          <button type="button" className="sf-chip-btn sf-lift" onClick={copy} style={{ position: 'relative', isolation: 'isolate' }}>
            {copied ? t('common.copy') + ' ✓' : t('common.copy')}{copied && <BooCopied />}
          </button>
          <button type="button" className="sf-send sf-lift" onClick={run} title="Opens a terminal window and runs this command there">
            ▶ Run
          </button>
        </div>
      )}
      {ran && !tool.found && <div style={{ fontSize: 12, color: 'var(--cth-ink-700)' }}>{ran}</div>}

      {(tool.note || tool.docsUrl) && (
        <div style={{ fontSize: 11, color: 'var(--cth-ink-700)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tool.note && <span>{tool.note}</span>}
          {tool.docsUrl && (
            <a
              href={tool.docsUrl}
              onClick={(e) => { e.preventDefault(); void window.cth.openExternal(tool.docsUrl!); }}
              style={{ color: 'var(--cth-ink-700)' }}
            >{t('setupPanel.docs')}</a>
          )}
        </div>
      )}
    </div>
  );
}

/** SkillFloor HQ: how the Extras tab groups the optional tools. */
const EXTRA_GROUPS: Array<{ title: string; wide: boolean; has: (t: ToolStatus) => boolean }> = [
  { title: 'Memory', wide: true, has: (t) => t.kind === 'memory' || t.id === 'uv' },
  { title: 'Other AI engines', wide: false, has: (t) => t.kind === 'engine' },
  { title: 'Helper', wide: true, has: (t) => t.kind !== 'memory' && t.kind !== 'engine' && t.id !== 'uv' }
];

/** One extra as a small tile: logo, name, status, Run. "More" shows the full row below. */
function ExtraTile({ tool, showWhy, open, onOpen, onRan }: { tool: ToolStatus; showWhy: boolean; open: boolean; onOpen: () => void; onRan: () => void }) {
  const [msg, setMsg] = useState('');
  const run = () => {
    void window.cth.runToolInstall(tool.id).then((r) => {
      setMsg(r.ok ? 'Running in a terminal window.' : (r.error ?? 'Could not open a terminal.'));
      if (r.ok) onRan();
    });
  };
  return (
    <div style={{ padding: '8px 9px', display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--cth-paper-100)',
      boxShadow: open ? '0 0 0 2px var(--sf-line)' : 'inset 0 0 0 1px var(--cth-ink-300)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>
        <AppIcon id={tool.id} size={24} />
        <span style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 14, color: 'var(--cth-ink-900)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {tool.label.charAt(0).toUpperCase() + tool.label.slice(1)}
        </span>
      </div>
      {showWhy && <div style={{ fontSize: 12, lineHeight: '16px', color: 'var(--cth-ink-700)' }}>{tool.note ?? tool.why}</div>}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        <StatusChip tool={tool} />
        {!tool.found && tool.installCommand && <button type="button" className="sf-send sf-lift sf-send-sm" onClick={run}>▶ Run</button>}
        <button type="button" onClick={onOpen} aria-expanded={open}
          style={{ marginLeft: 'auto', border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--cth-ink-700)', textDecoration: 'underline' }}>
          {open ? 'less' : 'more'}
        </button>
      </div>
      {msg && <div style={{ fontSize: 11.5, color: 'var(--cth-ink-700)' }}>{msg}</div>}
    </div>
  );
}

export function SetupPanel({ onDone }: { onDone?: () => void } = {}) {
  const { t } = useTranslation();
  const [tools, setTools] = useState<ToolStatus[] | null>(null);
  const [busy, setBusy] = useState(false);
  const requestDispatchSeed = useStore((s) => s.requestDispatchSeed);
  const requestCommandCenterTab = useStore((s) => s.requestCommandCenterTab);

  const refresh = useCallback(async () => {
    setBusy(true);
    try { setTools(await window.cth.toolsStatus()); }
    catch { setTools([]); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  // SkillFloor HQ: after Run, check quietly every 6 s for 5 minutes, so "Not set up"
  // turns to "Ready" without a click. Each Run restarts the 5 minutes.
  const [watchUntil, setWatchUntil] = useState(0);
  useEffect(() => {
    if (!watchUntil) return;
    const iv = setInterval(() => {
      if (Date.now() > watchUntil) { setWatchUntil(0); return; }
      void window.cth.toolsStatus().then(setTools, () => { /* keep the last list */ });
    }, 6000);
    return () => clearInterval(iv);
  }, [watchUntil]);
  const onRan = useCallback(() => setWatchUntil(Date.now() + 5 * 60_000), []);
  const [toolTab, setToolTab] = useState<'needed' | 'extras'>('needed');
  const [openTool, setOpenTool] = useState<string | null>(null);

  // SkillFloor HQ: only Claude Code and Git are needed; everything else is optional
  // and folded away. Only what is needed is handed to the Boss to install.
  const needed = useMemo(() => (tools ?? []).filter((t) => NEEDED.includes(t.id)), [tools]);
  const missingEssential = useMemo(() => needed.filter((t) => !t.found), [needed]);
  const readyCount = needed.filter((t) => t.found).length;
  const optional = (tools ?? []).filter((t) => !NEEDED.includes(t.id));

  const askMichael = () => {
    if (missingEssential.length === 0) return;
    requestDispatchSeed(setupPrompt(missingEssential));
    requestCommandCenterTab('floor'); // the dispatch box lives on the monitor tab
    // This panel lives in a modal now — leaving it open would hide the very box
    // we just filled in.
    onDone?.();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontFamily: 'var(--cth-font-ui)', fontWeight: 700, fontSize: 15 }}>{t('setupPanel.title')}</div>
          <div style={{ fontSize: 12, color: 'var(--cth-ink-700)', marginTop: 2 }}>
            {tools === null
              ? t('setupPanel.checking')
              : `Needed: ${readyCount} of ${needed.length} ready.${missingEssential.length ? '' : ' You are all set.'}`}
          </div>
        </div>
        <PixelButton variant="ghost" onClick={() => void refresh()} disabled={busy}>
          {busy ? t('setupPanel.checkingBtn') : t('setupPanel.recheck')}
        </PixelButton>
      </div>

      {/* The headline action. Present but disabled when nothing is missing, so the
          page reads the same either way rather than the button vanishing. */}
      <div style={{
        padding: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap',
        background: missingEssential.length ? 'var(--cth-lemon-light)' : 'var(--cth-cream-100)',
        boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)'
      }}>
        <div style={{ flex: 1, minWidth: 220, fontSize: 12, color: 'var(--cth-ink-700)', lineHeight: 1.5 }}>
          {missingEssential.length
            ? t('setupPanel.askDesc', { count: missingEssential.length })
            : t('setupPanel.allReady')}
        </div>
        <PixelButton variant="primary" onClick={askMichael} disabled={missingEssential.length === 0}>
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
            <Icon name="sparkle" /> {t('setupPanel.askMichael')}
          </span>
        </PixelButton>
      </div>

      {/* SkillFloor HQ: Needed | Extras, a pixel switch like Floor 1 / Floor 2. */}
      <div role="tablist" aria-label="Tools" style={{ display: 'flex', boxShadow: '0 0 0 2px var(--sf-line)', width: 'max-content' }}>
        {(['needed', 'extras'] as const).map((k) => {
          const on = toolTab === k;
          const list = k === 'needed' ? needed : optional;
          return (
            <button key={k} type="button" role="tab" aria-selected={on} onClick={() => { setToolTab(k); setOpenTool(null); }}
              style={{ border: 'none', cursor: 'pointer', padding: '6px 16px', fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 15,
                background: on ? '#4caf50' : 'var(--cth-paper-100)', color: on ? '#fff' : 'var(--cth-ink-900)' }}>
              {k === 'needed' ? 'Needed' : 'Extras'} <span style={{ fontSize: 12, opacity: 0.85 }}>{list.filter((x) => x.found).length}/{list.length}</span>
            </button>
          );
        })}
      </div>
      <div style={{ fontSize: 13, color: 'var(--cth-ink-700)', marginTop: -6 }}>
        {toolTab === 'needed' ? 'What every user must have. Tap Extras to see memory and other AI engines.' : 'Not needed to use the app. Add them when you want more.'}
      </div>

      {toolTab === 'needed' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {needed.map((tool) => <ToolRow key={tool.id} tool={tool} onRan={onRan} />)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {EXTRA_GROUPS.map((g) => {
            const rows = optional.filter(g.has);
            if (rows.length === 0) return null;
            const open = rows.find((r) => r.id === openTool);
            return (
              <div key={g.title} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontFamily: 'var(--sf-font-title)', fontWeight: 900, fontSize: 15, color: 'var(--cth-ink-900)', marginTop: 4 }}>{g.title}</div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${g.wide ? 230 : 170}px, 1fr))`, gap: 6 }}>
                  {rows.map((tool) => (
                    <ExtraTile key={tool.id} tool={tool} showWhy={g.wide} open={openTool === tool.id}
                      onOpen={() => setOpenTool(openTool === tool.id ? null : tool.id)} onRan={onRan} />
                  ))}
                </div>
                {open && <ToolRow tool={open} onRan={onRan} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
