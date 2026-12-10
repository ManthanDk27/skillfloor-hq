/**
 * SkillFloor HQ: reads and writes one office's skill choices
 * (<home>/hive/skills.json); shared/officeSkills.ts says what they mean.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { listLocalSkills } from './skills';
import { officeSkillRows, officeSkillsOff, sanitizeChoices, type OfficeSkillChoices, type OfficeSkillRow } from '../shared/officeSkills';

const fileOf = (home: string): string => join(home, 'hive', 'skills.json');

export function readChoices(home: string | null | undefined): OfficeSkillChoices {
  if (!home) return {};
  try { return existsSync(fileOf(home)) ? sanitizeChoices(JSON.parse(readFileSync(fileOf(home), 'utf8'))) : {}; }
  catch { return {}; }
}

/** The person's own Claude Code skills, from ~/.claude/skills. */
function ownSkills(): Array<{ folder: string; name: string; description: string }> {
  const root = join(homedir(), '.claude', 'skills');
  try {
    return listLocalSkills({ cwds: [], bundledDir: null })
      .filter((s) => s.provider === 'claude' && s.scope === 'user' && dirname(s.path) === root)
      .map((s) => ({ folder: s.path.slice(root.length + 1), name: s.name, description: s.description }));
  } catch { return []; }
}

export function officeSkillList(home: string | null | undefined): OfficeSkillRow[] {
  return officeSkillRows(readChoices(home), ownSkills());
}

/** The skill folders off in this office, for a worker starting now. */
export function officeSkillsOffAt(home: string | null | undefined): string[] {
  return home ? officeSkillsOff(officeSkillList(home)) : [];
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
