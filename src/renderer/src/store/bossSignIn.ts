/**
 * SkillFloor: is Claude signed in, and the one click that signs the Boss in.
 *
 * The answer comes from `claude auth status` (main). The click never types a
 * login for the person: when the Boss's own terminal shows Claude's
 * "Select login method" menu it presses Enter (the default, a Claude account),
 * and Claude opens the browser where the person signs in. Otherwise it opens
 * the Boss's terminal so the person sees what Claude is asking.
 */
import { useSyncExternalStore } from 'react';
import { useStore } from './store';
import { terminalTailText } from '@/components/terminalPool';

export type SignInFlow = 'idle' | 'waiting';
interface State { signedIn: boolean | null; flow: SignInFlow }

let state: State = { signedIn: null, flow: 'idle' };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function bossPty(): { id: string; ptyId: string } | null {
  const boss = useStore.getState().agents.find((a) => a.isGod && a.ptyId);
  return boss?.ptyId ? { id: boss.id, ptyId: boss.ptyId } : null;
}

const THEME_MENU = /choose the text style/i;
const LOGIN_MENU = /select login method/i;
const LOGIN_OK = /login successful[\s\S]*press enter to continue/i;

async function check(): Promise<void> {
  const res = await window.cth.claudeAuthStatus().catch(() => null);
  if (res !== null) {
    if (res && state.flow === 'waiting') {
      advance();
      set({ signedIn: true, flow: 'idle' });
    } else {
      set({ signedIn: res });
    }
  }
  schedule();
}

/** Claude's first-run screens before and after the browser step, each taken
 *  once with Enter (its default) after the person's click: the text style
 *  question, the login menu (a Claude account), and "Login successful". */
const pressed = new Set<string>();
function advance(): boolean {
  const b = bossPty();
  const tail = b ? terminalTailText(b.ptyId) : null;
  if (!b || !tail) return false;
  for (const [key, re] of [['ok', LOGIN_OK], ['menu', LOGIN_MENU], ['theme', THEME_MENU]] as const) {
    if (re.test(tail) && !pressed.has(key)) {
      pressed.add(key);
      void window.cth.writePty(b.ptyId, '\r');
      return true;
    }
  }
  return false;
}
let stepper: ReturnType<typeof setInterval> | null = null;

function schedule(): void {
  if (timer) clearTimeout(timer);
  // Fast while waiting for a sign in, slow once signed in (catches expiry).
  const ms = state.signedIn === true ? 10 * 60_000 : state.flow === 'waiting' ? 3_000 : 8_000;
  timer = setTimeout(() => { void check(); }, ms);
}

function ensureStarted(): void {
  if (started) return;
  started = true;
  void check();
}

export function useClaudeSignIn(): State {
  ensureStarted();
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => state
  );
}

/** The bubble's and the card's button. */
export function startBossSignIn(): void {
  pressed.clear();
  if (!advance()) showBossTerminal();
  set({ flow: 'waiting' });
  // Walk the screens as they appear, for up to five minutes.
  if (stepper) clearInterval(stepper);
  const until = Date.now() + 5 * 60_000;
  stepper = setInterval(() => {
    if (state.flow !== 'waiting' || Date.now() > until) { if (stepper) clearInterval(stepper); stepper = null; return; }
    advance();
  }, 1000);
  schedule();
}

export function showBossTerminal(): void {
  const b = bossPty();
  const s = useStore.getState();
  if (b) s.select(b.id);
  s.requestCommandCenterTab('terminal');
}
