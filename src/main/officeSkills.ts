/**
 * SkillFloor HQ: reads and writes one office's skill choices
 * (<home>/hive/skills.json); shared/officeSkills.ts says what they mean.
 * Also lists the skills inside the person's Claude Code plugins, and adds a
 * skill with "+ Add skill" (from a folder here; links and Browse go through
 * main/skills.ts installSkill).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { listLocalSkills, parseSkillFrontmatter, safeSkillDirName } from './skills';
import {
  officePluginSkillsOff, officeSkillRows, officeSkillsOff, sanitizeChoices,
  type OfficeSkillChoices, type OfficeSkillRow, type PluginSkill
} from '../shared/officeSkills';

const fileOf = (home: string): string => join(home, 'hive', 'skills.json');
const userSkillsRoot = (): string => join(homedir(), '.claude', 'skills');
/** Which project added which of the person's skills: `{ "<folder>": "<home>" }`. */
const addedFile = (): string => join(homedir(), '.claude', 'skillfloor-added-skills.json');

export function readChoices(home: string | null | undefined): OfficeSkillChoices {
  if (!home) return {};
  try { return existsSync(fileOf(home)) ? sanitizeChoices(JSON.parse(readFileSync(fileOf(home), 'utf8'))) : {}; }
  catch { return {}; }
}

function readAdded(): Record<string, string> {
  try {
    const raw = JSON.parse(readFileSync(addedFile(), 'utf8')) as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => typeof v === 'string' && safeSkillDirName(k) === k)) as Record<string, string>;
  } catch { return {}; }
}

function markAdded(folder: string, home: string): void {
  try { writeFileSync(addedFile(), JSON.stringify({ ...readAdded(), [folder]: home }, null, 2), 'utf8'); }
  catch { /* only changes the default in other projects */ }
}

/** The person's own Claude Code skills, from ~/.claude/skills. */
function ownSkills(home: string | null | undefined): Array<{ folder: string; name: string; description: string; addedElsewhere?: boolean }> {
  const root = userSkillsRoot();
  const added = readAdded();
  try {
    return listLocalSkills({ cwds: [], bundledDir: null })
      .filter((s) => s.provider === 'claude' && s.scope === 'user' && dirname(s.path) === root)
      .map((s) => {
        const folder = s.path.slice(root.length + 1);
        const from = added[folder];
        return { folder, name: s.name, description: s.description, ...(from && home && from !== home ? { addedElsewhere: true } : {}) };
      });
  } catch { return []; }
}

/** Skills inside the person's turned on Claude Code plugins. */
export function pluginSkills(): PluginSkill[] {
  const base = join(homedir(), '.claude');
  let installed: Record<string, Array<{ installPath?: unknown }>> = {};
  let enabled: Record<string, unknown> = {};
  try { installed = (JSON.parse(readFileSync(join(base, 'plugins', 'installed_plugins.json'), 'utf8')) as { plugins?: typeof installed }).plugins ?? {}; } catch { return []; }
  try { enabled = (JSON.parse(readFileSync(join(base, 'settings.json'), 'utf8')) as { enabledPlugins?: typeof enabled }).enabledPlugins ?? {}; } catch { /* none listed as on */ }
  const out: PluginSkill[] = [];
  for (const [key, copies] of Object.entries(installed)) {
    if (enabled[key] !== true || !Array.isArray(copies)) continue;
    const plugin = key.split('@')[0];
    const dir = copies[0]?.installPath;
    if (typeof dir !== 'string') continue;
    let folders: string[] = [];
    try { folders = readdirSync(join(dir, 'skills')); } catch { continue; }
    for (const folder of folders) {
      const md = join(dir, 'skills', folder, 'SKILL.md');
      try {
        if (!existsSync(md) || statSync(md).size > 256 * 1024) continue;
        const fm = parseSkillFrontmatter(readFileSync(md, 'utf8'));
        out.push({ plugin, folder, name: fm.name?.trim() || folder, description: (fm.description ?? '').trim() });
      } catch { /* unreadable: left out */ }
    }
  }
  return out.sort((a, b) => a.plugin.localeCompare(b.plugin) || a.name.localeCompare(b.name));
}

export function officeSkillList(home: string | null | undefined): OfficeSkillRow[] {
  return officeSkillRows(readChoices(home), ownSkills(home), pluginSkills());
}

/** The skill folders off in this office, for a worker starting now. */
export function officeSkillsOffAt(home: string | null | undefined): string[] {
  return home ? officeSkillsOff(officeSkillList(home)) : [];
}

/** The plugin skills off in this office, as `plugin:skill` names. */
export function officePluginSkillsOffAt(home: string | null | undefined): string[] {
  return home ? officePluginSkillsOff(officeSkillList(home)) : [];
}

export function setOfficeSkill(home: string, id: string, on: boolean): void {
  const next = { ...readChoices(home), [id]: on };
  mkdirSync(join(home, 'hive'), { recursive: true });
  writeFileSync(fileOf(home), JSON.stringify(sanitizeChoices(next), null, 2), 'utf8');
}

/** "Use recommended": forget every change. */
export function resetOfficeSkills(home: string): void {
  rmSync(fileOf(home), { force: true });
}

/** Size limits for a skill added from a folder: the same spirit as installSkill's. */
const MAX_FILES = 200;
const MAX_BYTES = 5 * 1024 * 1024;

/** Looks at a folder before adding it: is it a skill, and how big. */
export function inspectSkillFolder(src: string): { ok: true; folder: string; name: string; description: string; files: number; bytes: number } | { ok: false; error: string } {
  const md = join(src, 'SKILL.md');
  if (!existsSync(md)) return { ok: false, error: 'That folder has no SKILL.md, so it is not a skill.' };
  const folder = safeSkillDirName(basename(src));
  if (!folder) return { ok: false, error: 'That folder name cannot be used for a skill.' };
  let files = 0; let bytes = 0;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isSymbolicLink()) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (e.name !== '.git' && e.name !== 'node_modules') walk(p); continue; }
      files += 1; bytes += statSync(p).size;
      if (files > MAX_FILES || bytes > MAX_BYTES) throw new Error('too big');
    }
  };
  try { walk(src); } catch { return { ok: false, error: `That folder is too big for a skill (over ${MAX_FILES} files or 5 MB).` }; }
  const fm = parseSkillFrontmatter(readFileSync(md, 'utf8'));
  return { ok: true, folder, name: fm.name?.trim() || folder, description: (fm.description ?? '').trim(), files, bytes };
}

/** Copies a skill folder into ~/.claude/skills and turns it on for this project. */
export function addSkillFromFolder(home: string, src: string): { ok: true; name: string } | { ok: false; error: string } {
  const info = inspectSkillFolder(src);
  if (!info.ok) return info;
  const dest = join(userSkillsRoot(), info.folder);
  if (existsSync(dest)) return { ok: false, error: `You already have a skill called ${info.folder}.` };
  mkdirSync(userSkillsRoot(), { recursive: true });
  cpSync(src, dest, { recursive: true, filter: (p) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(p.slice(src.length)) });
  noteAddedHere(home, info.folder);
  return { ok: true, name: info.name };
}

/** A skill just added in this project: on here, off by default in the others. */
export function noteAddedHere(home: string, folder: string): void {
  markAdded(folder, home);
  setOfficeSkill(home, `own:${folder}`, true);
}
