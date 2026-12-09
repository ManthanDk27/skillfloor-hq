// The Office cast — ROSTER METADATA ONLY. No pixi, no canvas, no sprite art.
//
// WHY THIS FILE EXISTS, SEPARATE FROM cast.ts. The roster (names, display names,
// shirt colours, blurbs, the default character) is part of the AGENT MODEL: the
// store, useHive and the add/edit-agent modals all need it. `cast.ts` cannot
// serve them, because it imports `Texture` from pixi.js and the procedural
// portrait painter at module top level, so a single value import of OFFICE_CAST
// from a modal was enough to pull the entire sprite and WebGL stack into the
// startup graph.
//
// Splitting the data out costs nothing (it is plain objects). cast.ts
// re-exports everything here, so scene code that wants both the roster and the
// frames can keep importing from cast.ts alone.
//
// THREE KINDS OF CHARACTER. A `character` on an agent is one of:
//   - a built-in name ('michael' … 'meredith'): the shipped cast below;
//   - `custom:<id>`: a custom avatar kept in config.json and mirrored into
//     avatarRegistry.ts;
//   - `preset:<n>`: one of the generated presets (src/shared/avatars.ts).
// `castMemberFor` turns any of the three into the same CastMember shape the
// floor and the pickers already consume, so nothing downstream has to know
// which kind it holds.

import {
  type CustomAvatarId,
  type PresetAvatarId,
  CUSTOM_PREFIX,
  isCustomAvatarId,
  presetIndexOf,
  presetRecipe,
  rgbToHex
} from '@shared/avatars';
import { getCustomAvatar } from './avatarRegistry';

/** The cast that ships with the app. Closed on purpose: portraitArt's
 *  CAST_RECIPES is keyed on this, so adding a name here fails the build until
 *  its recipe exists. */
export type BuiltinCharacterName =
  | 'michael' | 'jim' | 'pam' | 'dwight' | 'kevin' | 'angela'
  | 'oscar' | 'stanley' | 'phyllis' | 'andy' | 'kelly' | 'ryan'
  | 'toby' | 'creed' | 'meredith' | 'javascript';

/** Anything an agent's `character` field may hold. See the header. */
export type OfficeCharacterName = BuiltinCharacterName | CustomAvatarId | PresetAvatarId;

export interface CastMember {
  name: OfficeCharacterName;
  displayName: string;
  /** Signature accent color (hex) — used for the in-scene selection glow. */
  shirt: string;
  /** Blurb shown when this character is picked / has no description yet. */
  blurb: string;
}

/** Selectable roster, in display order. Built-ins only: custom avatars and
 *  presets are listed by the picker from their own sources. */
// SkillFloor HQ's team. The internal names are the original app's keys (kept so
// saved agents still resolve); what people see is the display name and the art
// in teamArt.ts.
export const OFFICE_CAST: CastMember[] = [
  { name: 'michael',    displayName: 'Boss',            shirt: '#5a6b8c', blurb: 'Runs the floor' },
  { name: 'angela',     displayName: 'Manager',         shirt: '#8a86a6', blurb: 'Runs the team and reports to the Boss' },
  { name: 'toby',       displayName: 'Penny',           shirt: '#c9a227', blurb: 'Token saver' },
  { name: 'kelly',      displayName: 'QA Tester',       shirt: '#8e4fa8', blurb: 'Clicks every button to find bugs' },
  { name: 'ryan',       displayName: 'Web Researcher',  shirt: '#e6e6e6', blurb: 'Searches the web, reads docs, looks at the site' },
  { name: 'jim',        displayName: 'React',           shirt: '#6fa8dc', blurb: 'Builds the components' },
  { name: 'pam',        displayName: 'Tailwind',        shirt: '#9caf88', blurb: 'Styles the layout' },
  { name: 'dwight',     displayName: 'Frontend Design', shirt: '#d8b23a', blurb: 'Picks colors and fonts' },
  { name: 'kevin',      displayName: 'GitHub',          shirt: '#4a7ab5', blurb: 'Branches, commits and pull requests' },
  { name: 'oscar',      displayName: 'Figma',           shirt: '#2f4f8f', blurb: 'Reads the design' },
  { name: 'stanley',    displayName: 'Docs',            shirt: '#8c6b4b', blurb: 'Writes the docs' },
  { name: 'phyllis',    displayName: 'Supabase',        shirt: '#4b6b3a', blurb: 'Database and auth' },
  { name: 'andy',       displayName: 'Python',          shirt: '#3f7f3f', blurb: 'Python code' },
  { name: 'creed',      displayName: 'Java',            shirt: '#9a6b3a', blurb: 'Java code' },
  { name: 'meredith',   displayName: 'C++',             shirt: '#b5544a', blurb: 'C++ code' },
  { name: 'javascript', displayName: 'JavaScript',      shirt: '#e0b020', blurb: 'JavaScript code' },
];

export const CAST_BY_NAME: Record<BuiltinCharacterName, CastMember> =
  Object.fromEntries(OFFICE_CAST.map((c) => [c.name, c])) as Record<BuiltinCharacterName, CastMember>;

/** Always a built-in: it is what an unknown or deleted character falls back to. */
export const DEFAULT_CHARACTER: BuiltinCharacterName = 'jim';

export function isBuiltinCharacter(name: string): name is BuiltinCharacterName {
  return Object.prototype.hasOwnProperty.call(CAST_BY_NAME, name);
}

/** The roster entry for any character the app can draw: a built-in, a custom
 *  avatar that is currently registered, or a preset. Undefined for a name
 *  nothing can draw (a deleted avatar, a typo), which callers treat exactly as
 *  they treated an unknown built-in: fall back to DEFAULT_CHARACTER. */
export function castMemberFor(name: string): CastMember | undefined {
  if (isBuiltinCharacter(name)) return CAST_BY_NAME[name];
  if (isCustomAvatarId(name)) {
    const a = getCustomAvatar(name.slice(CUSTOM_PREFIX.length));
    return a ? { name, displayName: a.name, shirt: rgbToHex(a.recipe.c1), blurb: a.name } : undefined;
  }
  const p = presetIndexOf(name);
  if (p !== null) {
    return { name: name as PresetAvatarId, displayName: `Preset ${p + 1}`, shirt: rgbToHex(presetRecipe(p).c1), blurb: `Preset ${p + 1}` };
  }
  return undefined;
}

export function hexToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/** Portrait frame size, in source pixels. Lives HERE rather than in portraitArt
 *  so a component can size its canvas without importing the painter: SpritePortrait
 *  needs these two numbers synchronously at render, and loads the painting code
 *  dynamically. portraitArt re-exports
 *  them, so its own callers are unaffected. */
export const PORTRAIT_W = 18;
export const PORTRAIT_H = 28;
