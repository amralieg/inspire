// REQ-416 (c139g30): the App draws each kind in one of 12 styles chosen per kind, not one shared frame. Runs the real kinds.js resolution
// and lead ordering over the real registry. The must-fail case loads a planted copy of kinds.js whose styleOfKind returns one style for every kind; the check rejects it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leadSections, styleById, styleOfPage } from '../src/kinds.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REGISTRY = JSON.parse(readFileSync(join(HERE, '..', '..', 'kinds.json'), 'utf8'));
const COORDS = { records: { detail: [{ column: 'lat' }, { column: 'lon' }] } };

// Distinct styles the kinds resolve to, through the real page resolver. A single shared frame gives 1.
const styleIdsOf = (kindIds) => new Set(kindIds.map((id) => styleOfPage({ kind: id, ...COORDS })?.id));
// A shared-frame regression: fewer than the 12 styles are reached.
const sharedFrame = (ids) => ids.size < 12;

test('REQ-416 must-keep: the real registry resolves its kinds to all 12 styles through styleOfPage', () => {
  const ids = styleIdsOf(REGISTRY.kinds.map((k) => k.id));
  assert.equal(ids.size, 12, [...ids].join());
  assert.equal(sharedFrame(ids), false);
});

test('REQ-416 must-keep: two styles lead the first screen with different sections of the same layout', () => {
  const sections = ['todo', 'kpis', 'decision_list', 'charts', 'tables'];
  const news = leadSections(styleById('news'), sections, {});
  const agent = leadSections(styleById('agent'), sections, {});
  assert.notDeepEqual(news, agent);
});

test('REQ-416 must-fail: a kinds.js that gives every kind one style is caught as a shared frame', async () => {
  const file = new URL('../src/kinds.js', import.meta.url);
  const real = readFileSync(file, 'utf8');
  // The planted source: every kind resolves to the 'news' style (a shared frame). Relative imports point at the real files.
  const planted = real
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${new URL(rel, file).href}'`)
    .replace('export const styleOfKind = (kind) =>', "export const styleOfKind = (kind) => (kind ? styleById('news') : null);\nconst realStyleOfKind = (kind) =>");
  assert.notEqual(planted, real, 'the mutant was planted');
  const mutant = await import(`data:text/javascript,${encodeURIComponent(planted)}`);
  const ids = new Set(REGISTRY.kinds.map((k) => mutant.styleOfPage({ kind: k.id, ...COORDS })?.id));
  assert.equal(sharedFrame(ids), true, [...ids].join());
});
