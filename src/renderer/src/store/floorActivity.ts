/**
 * SkillFloor HQ: the floor's recent activity, as the office sees it happen
 * (a task finished, the Boss called someone, the Reviewer approved, a coffee
 * break, going home, coming back, needing you). Kept in memory for this run,
 * newest first, capped. Read with useFloorActivity().
 */
import { useSyncExternalStore } from 'react';

export interface FloorEvent {
  id: number;
  icon: string;
  title: string;
  sub?: string;
  ts: number;
}

const MAX = 40;
let events: FloorEvent[] = [];
let nextId = 1;
const subs = new Set<() => void>();

export function logFloorEvent(icon: string, title: string, sub?: string): void {
  const now = Date.now();
  // The same line twice within a few seconds is one event (status updates repeat).
  const last = events[0];
  if (last && last.title === title && last.sub === sub && now - last.ts < 8000) return;
  events = [{ id: nextId++, icon, title, sub, ts: now }, ...events].slice(0, MAX);
  subs.forEach((fn) => fn());
}

export function useFloorActivity(): FloorEvent[] {
  return useSyncExternalStore(
    (fn) => { subs.add(fn); return () => subs.delete(fn); },
    () => events
  );
}

/** "now", "2m ago", "1h ago". */
export function agoText(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return 'now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}
