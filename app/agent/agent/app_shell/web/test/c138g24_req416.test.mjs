// REQ-416: 12 App styles are chosen per kind (header, first screen, theme), replacing the one shared frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kinds } from './c138g24_src.mjs';

const problems = (styles) => {
  const out = [];
  const ids = styles.map((s) => s.id);
  if (styles.length !== 12) out.push(`${styles.length} styles, want 12`);
  if (new Set(ids).size !== ids.length) out.push('duplicate style id');
  for (const s of styles) {
    if (!s.label || !s.theme || !Array.isArray(s.lead) || !s.lead.length) out.push(`${s.id}: label, theme and lead are required`);
    if (s.fallback && !ids.includes(s.fallback)) out.push(`${s.id}: unknown fallback ${s.fallback}`);
  }
  return out;
};

test('must-fail: a duplicate id, a missing lead and a dangling fallback are caught', () => {
  const styles = structuredClone(kinds().app_styles);
  styles[1].id = styles[0].id;
  styles[2].lead = [];
  styles[7].fallback = 'nowhere';
  const found = problems(styles).join('|');
  assert.match(found, /duplicate style id/);
  assert.match(found, /lead are required/);
  assert.match(found, /unknown fallback/);
});

test('must-keep: kinds.json carries 12 complete, distinct App styles', () => {
  assert.deepEqual(problems(kinds().app_styles), []);
});
