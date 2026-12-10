/**
 * The start of the app's bar off the Mac, where the window has no title bar or
 * menu row of its own (design/windowChrome.ts; Pam's limits-bar preview,
 * section G): the 16px app mark, then one button that holds the application
 * menu (File, Edit, View, Window, item for item), opened under it and drawn
 * pressed while it is open. Draws nothing on the Mac.
 */
import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import brandLogo from '@brand/logo.png?url';
import { OWN_FRAME } from '../design/windowChrome';

export function WindowMenuButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!OWN_FRAME) return null;
  const label = t('pro.chrome.windowMenu');
  const pop = (e: MouseEvent<HTMLButtonElement>): void => {
    const r = e.currentTarget.getBoundingClientRect();
    setOpen(true);
    // Answers when the menu closes.
    void window.cth.windowChrome.popupMenu(r.left, r.bottom).finally(() => setOpen(false));
  };
  const pressed = open ? { boxShadow: 'inset 0 0 0 1px var(--cth-ink-300)', background: 'var(--cth-paper-100)' } : {};
  // SkillFloor HQ: the logo itself is the menu button; its outline shows on hover and while open.
  return (
    <button
      type="button"
      // The app's own tip, left anchored at the bar's left end, not a native title: a native tooltip stayed up
      // over the open menu and covered File. No tip while the menu is open.
      className={open ? 'cth-titlebar-nodrag sf-logo-menu' : 'cth-titlebar-nodrag sf-logo-menu cth-tip cth-tip-left'}
      data-tip={label}
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={pop}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 38, padding: '0 6px 0 4px', flexShrink: 0, background: 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', color: 'var(--cth-ink-700)', ...pressed }}
    >
      <img src={brandLogo} alt="" style={{ width: 30, height: 30, display: 'block', imageRendering: 'pixelated' }} />
      <span aria-hidden style={{ fontSize: 11, lineHeight: 1 }}>▾</span>
    </button>
  );
}
