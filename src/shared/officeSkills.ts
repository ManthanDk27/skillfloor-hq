/**
 * SkillFloor HQ: the Skills tab in Settings. Which skills the workers of THIS
 * office (project) may use, each with an ON/OFF key.
 *
 * Rows are the skills that ship with the app (grouped and named in plain words
 * here) plus the person's own skills in ~/.claude/skills. The office keeps only
 * what was changed from the default, in <home>/hive/skills.json
 * (`{ "<row id>": true | false }`); "Use recommended" deletes the changes.
 * A row that is OFF becomes deny rules for each worker at its next start
 * (shared/agentSkills.ts, the same path as one agent's switch).
 *
 * The app's own office machinery (capabilities, md-hive-sync) is always on and
 * not listed: without it a worker cannot read its inbox.
 */

export type OfficeSkillGroup = 'recommended' | 'optional' | 'own';

export interface OfficeSkillRow {
  id: string;
  name: string;
  description: string;
  group: OfficeSkillGroup;
  /** The skill folders this row switches. */
  folders: string[];
  on: boolean;
}

/** Changes from the default, as saved in hive/skills.json. */
export type OfficeSkillChoices = Record<string, boolean>;

const DATE_FOLDERS = ['temporal', 'today', 'yesterday', 'thisWeek', 'lastWeek', 'last7Days', 'last30Days',
  'thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear'];

/** The app's skills, in the order the tab shows them. */
export const BUILT_IN_SKILLS: Array<Omit<OfficeSkillRow, 'on'>> = [
  { id: 'planning-and-task-breakdown', name: 'Planning', description: 'Breaks big work into small steps, in order.', group: 'recommended', folders: ['planning-and-task-breakdown'] },
  { id: 'debugging-and-error-recovery', name: 'Debugging', description: 'Finds the real cause of a bug before fixing it.', group: 'recommended', folders: ['debugging-and-error-recovery'] },
  { id: 'code-review-and-quality', name: 'Code review', description: 'Checks the work for bugs before calling it done.', group: 'recommended', folders: ['code-review-and-quality'] },
  { id: 'frontend-design', name: 'Frontend design', description: 'Makes screens look designed, not generic.', group: 'recommended', folders: ['frontend-design'] },
  { id: 'frontend-ui-engineering', name: 'Screen building', description: 'Builds screens that work on every size and with a keyboard.', group: 'optional', folders: ['frontend-ui-engineering'] },
  { id: 'md-audit', name: 'Quick code check', description: 'Scans the project and lists likely problems. Changes nothing.', group: 'optional', folders: ['md-audit'] },
  { id: 'md-fetch-summarize', name: 'Web page summary', description: 'Reads a web link and sums it up.', group: 'optional', folders: ['md-fetch-summarize'] },
  { id: 'date-helpers', name: 'Date helpers', description: 'Knows what "last week" or "this month" means.', group: 'optional', folders: DATE_FOLDERS }
];

/** A row's default: recommended and your own skills are on, optional ones off. */
export const defaultOn = (group: OfficeSkillGroup): boolean => group !== 'optional';

/** The full list with each row's state. `own`: skill folders in ~/.claude/skills. */
export function officeSkillRows(choices: OfficeSkillChoices, own: Array<{ folder: string; name: string; description: string }>): OfficeSkillRow[] {
  const builtInFolders = new Set(BUILT_IN_SKILLS.flatMap((s) => s.folders));
  const rows: Array<Omit<OfficeSkillRow, 'on'>> = [
    ...BUILT_IN_SKILLS,
    ...own.filter((s) => !builtInFolders.has(s.folder))
      .map((s) => ({ id: `own:${s.folder}`, name: s.name, description: s.description, group: 'own' as const, folders: [s.folder] }))
  ];
  return rows.map((r) => ({ ...r, on: typeof choices[r.id] === 'boolean' ? choices[r.id] : defaultOn(r.group) }));
}

/** The skill folders turned off in this office. */
export const officeSkillsOff = (rows: OfficeSkillRow[]): string[] => rows.filter((r) => !r.on).flatMap((r) => r.folders);

/** Keeps only well formed entries from the saved file. */
export function sanitizeChoices(raw: unknown): OfficeSkillChoices {
  const out: OfficeSkillChoices = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'boolean' && /^(own:)?[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(k)) out[k] = v;
  }
  return out;
}
