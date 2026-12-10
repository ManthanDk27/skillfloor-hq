'use strict';

/** Settings > Skills: what a row's default is, what an office's choice overrides, and what gets switched off. */
const test = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts.cjs');
const { officeSkillRows, officeSkillsOff, sanitizeChoices } = loadTs('src/shared/officeSkills.ts');

const own = [{ folder: 'graphify', name: 'graphify', description: 'x' }];

test('recommended and own skills start on, optional ones off', () => {
  const rows = officeSkillRows({}, own);
  assert.equal(rows.find((r) => r.id === 'planning-and-task-breakdown').on, true);
  assert.equal(rows.find((r) => r.id === 'date-helpers').on, false);
  assert.equal(rows.find((r) => r.id === 'own:graphify').on, true);
});

test('a saved choice wins over the default, and an off row switches all its folders off', () => {
  const rows = officeSkillRows({ 'planning-and-task-breakdown': false, 'md-audit': true, 'own:graphify': false }, own);
  const off = officeSkillsOff(rows);
  assert.ok(off.includes('planning-and-task-breakdown'));
  assert.ok(off.includes('graphify'));
  assert.ok(off.includes('today') && off.includes('temporal'));
  assert.ok(!off.includes('md-audit'));
});

test('a bad saved file keeps only true/false entries with a safe name', () => {
  assert.deepEqual(sanitizeChoices({ ok: true, bad: 'yes', '../x': false, 'own:a b': true }), { ok: true });
  assert.deepEqual(sanitizeChoices('nope'), {});
});
