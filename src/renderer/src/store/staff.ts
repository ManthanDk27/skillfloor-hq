/**
 * SkillFloor: the Boss, the Manager and Penny are the office's fixed staff.
 * A Manager temp the Boss starts IS the office Manager, so it gets no card,
 * desk or Team entry of its own; and nobody can be added wearing a staff look.
 */
export const STAFF_LOOKS: ReadonlySet<string> = new Set(['michael', 'angela', 'toby']);

/** The Boss's Manager temp (named "Manager", or the older "Reviewer"; or an id saying so). */
export function isReviewerTemp(a: { isGod?: boolean; name: string; id: string }): boolean {
  return !a.isGod && (/^(reviewer|manager)\b/i.test(a.name.trim()) || /(^|-)(review(er)?|manager)(-|$)/i.test(a.id));
}
