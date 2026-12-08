/**
 * Product analytics — DISABLED in SkillFloor HQ.
 *
 * SkillFloor HQ sends no telemetry. Nothing in this module leaves the machine:
 * the original PostHog client was removed and every method is a no-op. The
 * exports are kept so existing call sites compile unchanged.
 */
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export type AnalyticsFeature = 'slack_trigger' | 'webhook_trigger' | 'hire_install' | 'voice_dictation';
export type SpawnFailReason = 'cli_missing' | 'cwd_missing' | 'already_running' | 'spawn_error';
export type InstallRung = 'npm' | 'node-then-npm' | 'native';
export type InstallOutcome = 'agent_launched' | 'install_failed';
export const MESSAGE_SURFACES = ['terminal', 'composer', 'steer', 'hive'] as const;
export type MessageSurface = typeof MESSAGE_SURFACES[number];

const RENDERER_MESSAGE_SURFACES: ReadonlySet<string> = new Set<string>(['terminal', 'composer']);
export function isRendererMessageSurface(v: unknown): v is MessageSurface {
  return typeof v === 'string' && RENDERER_MESSAGE_SURFACES.has(v);
}

export interface AnalyticsInitOptions {
  stateDir: string;
  appVersion: string;
  enabled: boolean;
}

/** No-op analytics: keeps the old API, sends nothing, writes nothing. */
export class Analytics {
  init(_opts: AnalyticsInitOptions): void {}
  setEnabled(_on: boolean): void {}
  track(_event: string, _props: Record<string, string> = {}): void {}
  trackMessageSent(_surface: MessageSurface): void {}
  trackFeature(_feature: AnalyticsFeature): void {}
  async endSession(): Promise<void> {}
}

/** The version this install last ran, kept beside the install id in userData.
 *  Deleting the app's data dir clears it exactly like the install id. */
const VERSION_STAMP_FILE = 'telemetry-last-version';

/** Semver-shaped and nothing else. The stamp is an ordinary file in userData
 *  that a user can edit, so it is re-validated on the way out — that keeps
 *  `from_version` provably closed-form and honours TELEMETRY.md's "nothing
 *  free-form" promise even against a hand-edited state dir. */
const VERSION_RE = /^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}(?:-[0-9A-Za-z.]{1,32})?$/;

/** A type alias, NOT an interface: `track()` takes `Record<string, string>` and
 *  TypeScript only gives object *type aliases* an implicit index signature. */
export type VersionTransition = {
  from_version: string;
  to_version: string;
};

/** The single place that decides whether a boot is a version change.
 *
 *  - `firstRun` (the install id was just minted) → a brand-new install, never
 *    an update. This is what keeps update_applied and first_run disjoint.
 *  - no stamp on an install that already had an id → the install predates
 *    version stamping, so it arrived here from SOME earlier version:
 *    `from_version: 'unknown'`. This is what makes the very first release
 *    carrying the event measurable, instead of silent for one whole cycle.
 *  - stamp !== current → a version change (a downgrade reports honestly, with
 *    from > to).
 *  - stamp === current → an ordinary relaunch. Nothing.
 *
 *  Pure and exported so the decision can be unit-tested without PostHog. */
export function updateTransition(
  previous: string | null,
  current: string,
  firstRun: boolean
): VersionTransition | null {
  if (firstRun) return null;
  if (!VERSION_RE.test(current)) return null; // can't name where we landed
  if (previous === current) return null;
  return {
    from_version: previous && VERSION_RE.test(previous) ? previous : 'unknown',
    to_version: current
  };
}

/** Raw stamp, or null when absent/unreadable. Never throws. */
export function readVersionStamp(stateDir: string): string | null {
  try {
    const file = join(stateDir, VERSION_STAMP_FILE);
    if (!existsSync(file)) return null;
    return readFileSync(file, 'utf8').trim() || null;
  } catch {
    return null;
  }
}

/** Best-effort. A failed stamp just means the transition may be reported again
 *  next boot; it must never take the app down. */
export function writeVersionStamp(stateDir: string, version: string): void {
  try {
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(join(stateDir, VERSION_STAMP_FILE), version + '\n', 'utf8');
  } catch (e) {
    console.error('[analytics] version stamp persist failed:', e);
  }
}

/** ── Was it OUR updater, or did the user reinstall by hand? ──────────────────
 *
 *  `update_applied` on its own says the version moved; it cannot say what moved
 *  it, because an auto-update and a manual re-download both keep userData, keep
 *  the install id, and advance the version. The obvious fix is a marker written
 *  by the OLD process when the user clicks restart-to-install — but the old
 *  process is a build already in the wild, so a marker added now would be
 *  useless for exactly the release we need to watch and would only start
 *  telling the truth one cycle later.
 *
 *  It turns out we do not need a new marker: `updater.ts` has appended one to
 *  `updater.log` since v0.3.7, and both lines below are byte-identical in the
 *  shipped v0.4.3 and v0.4.4 builds. An auto-update leaves this ordered pair:
 *
 *      update downloaded: <version> — waiting for the user to restart
 *      quitAndInstall requested by the user
 *
 *  Matching on the version is what makes it trustworthy: a leftover pair from a
 *  PREVIOUS upgrade names that older version, so it cannot be mistaken for this
 *  one. The pair is necessary but not sufficient, because `quitAndInstall()`
 *  can return without installing anything — so a launch that names a different
 *  version after the request, or a refused quit warning, takes it back to
 *  `manual`. That correction matters more from 0.4.5 on than it did before it:
 *  the title-bar badge is now the MANUAL download, so the user whose automatic
 *  install quietly did nothing is exactly the user who then reaches for manual,
 *  and crediting that install to `auto` would flatter the path that failed.
 *  The log is read only to derive the closed enum below — no line, path or
 *  message from it is ever sent.
 *
 *  Since 0.6.0 the updater only gives notice: releases are source only and
 *  people build the new version themselves. updater.ts no longer writes any of
 *  these lines, so every later move reads as `manual`, which is what it is.
 *  The matching stays so a log an older build wrote is still read correctly.
 */
const LOG_FILE = 'updater.log';
const LOG_DOWNLOADED = 'update downloaded: ';
const LOG_QUIT_REQUESTED = 'quitAndInstall requested by the user';
const LOG_QUIT_FAILED = 'quitAndInstall failed:';
/** Written once per packaged launch, naming the version that launched — in
 *  v0.4.3 and v0.4.4 as shipped, so it is readable for the 0.4.5 hop. */
const LOG_READY = /native updater ready \(current v([^)\s]+)\)/;
/** Only in 0.4.5 and later, so it starts paying off for the 0.4.6 hop. */
const LOG_QUIT_CANCELLED = 'quitAndInstall cancelled by the user at the quit warning';
/** The log grows by a line or two per update, never on a routine check, so this
 *  is years of history — but it is a user-writable file, so the read is bounded
 *  rather than trusting. */
const LOG_TAIL_BYTES = 128 * 1024;

/** `auto` our updater installed it, `manual` something else moved the version,
 *  `unknown` there is no log to read (and therefore no evidence either way). */
export type UpdateVia = 'auto' | 'manual' | 'unknown';

/** Pure: the whole decision, given the log text and where we landed. */
export function updateVia(logText: string | null, toVersion: string): UpdateVia {
  if (logText === null) return 'unknown';
  const lines = logText.split('\n');
  // The lookahead excludes every character a version can CONTINUE with, so
  // `0.4.5` matches neither `0.4.55` nor the prerelease `0.4.5-beta.1` — both
  // are different builds, and a download of one is no evidence about the other.
  const downloaded = new RegExp(
    `${LOG_DOWNLOADED}${toVersion.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}(?![0-9.\\-])`
  );

  // The LAST download of THIS version — anything earlier belongs to a previous
  // upgrade and would name a different version anyway.
  let i = -1;
  for (let n = 0; n < lines.length; n++) if (downloaded.test(lines[n])) i = n;
  if (i < 0) return 'manual';

  // A restart request that came AFTER that download. The log is append-only, so
  // file order is time order.
  let j = -1;
  for (let n = i + 1; n < lines.length; n++) if (lines[n].includes(LOG_QUIT_REQUESTED)) j = n;
  if (j < 0) return 'manual';

  // updater.ts logs the failure from the catch immediately after the request, so
  // an attempt that threw is the very next line — the app never quit, and
  // whatever moved the version afterwards was not us.
  if (lines[j + 1]?.includes(LOG_QUIT_FAILED)) return 'manual';

  // A request that threw is the easy case. The one that matters is the request
  // that returned cleanly and still did not install: `quitAndInstall()` reports
  // no outcome (updater.ts says so in its own header), so a silent no-op and a
  // successful install are the same line. The log tells them apart anyway,
  // because the app that runs NEXT identifies itself:
  //
  //  - a launch naming any version other than the one we landed on means a
  //    build that is not the target ran after the restart was asked for, so
  //    that restart did not install this version;
  //  - the user refusing the quit warning says the same thing outright.
  //
  // Both are disproof only. Their absence is not evidence of success, so this
  // still cannot see an install that failed with nothing running afterwards.
  for (let n = j + 1; n < lines.length; n++) {
    if (lines[n].includes(LOG_QUIT_CANCELLED)) return 'manual';
    const launched = LOG_READY.exec(lines[n]);
    if (launched && launched[1] !== toVersion) return 'manual';
  }
  return 'auto';
}

/** Last LOG_TAIL_BYTES of updater.log, or null when there is none to read.
 *  Never throws — a missing log is an answer ('unknown'), not a failure. */
export function readUpdaterLogTail(stateDir: string): string | null {
  let fd: number | null = null;
  try {
    const file = join(stateDir, LOG_FILE);
    if (!existsSync(file)) return null;
    fd = openSync(file, 'r');
    const size = fstatSync(fd).size;
    if (size === 0) return null;
    const length = Math.min(size, LOG_TAIL_BYTES);
    const buf = Buffer.allocUnsafe(length);
    readSync(fd, buf, 0, length, size - length);
    return buf.toString('utf8');
  } catch {
    return null;
  } finally {
    if (fd !== null) { try { closeSync(fd); } catch { /* nothing left to do */ } }
  }
}

/** Coarse, non-identifying session-length label. */
function durationBucket(ms: number): string {
  const m = ms / 60_000;
  if (m < 5) return '<5m';
  if (m < 30) return '5-30m';
  if (m < 120) return '30m-2h';
  if (m < 480) return '2-8h';
  return '8h+';
}

/** The process-wide singleton, mirroring how index.ts owns other services. */
export const analytics = new Analytics();
