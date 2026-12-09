/**
 * SkillFloor: the Boss, the Reviewer and Penny are the office's fixed staff.
 * A review temp the Boss starts IS the office Reviewer, so it gets no card,
 * desk or Team entry of its own; and nobody can be added wearing a staff look.
 */
export const STAFF_LOOKS: ReadonlySet<string> = new Set(['michael', 'angela', 'toby']);

/** The Boss's review temp (named "Reviewer", or an id with "review"). */
export function isReviewerTemp(a: { isGod?: boolean; name: string; id: string }): boolean {
  return !a.isGod && (/^reviewer\b/i.test(a.name.trim()) || /(^|-)review(er)?(-|$)/i.test(a.id));
}
