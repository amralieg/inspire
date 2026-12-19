// REQ-434: the Edit value panel opens as its own dialog outside the drawer, so the walker must look for Recalculate on the page, not inside the drawer scope.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../walk434.mjs', import.meta.url), 'utf8');
test('Recalculate is looked up among the visible dialogs, not scoped to the drawer', () => {
  const line = src.split('\n').find((l) => l.includes('const recalc ='));
  assert.ok(line, 'recalc line present');
  assert.doesNotMatch(line, /scope\.getByRole/);
  assert.match(line, /page\.locator\('\[role=dialog\]:visible'\)/);
});
test('the dialog loop can step through every wizard page, not just 8', () => {
  const m = src.match(/const WIZARD_MAX_PAGES = (\d+)/);
  assert.ok(m && Number(m[1]) >= 16, 'WIZARD_MAX_PAGES at least 16');
  assert.match(src, /i < WIZARD_MAX_PAGES/);
  assert.doesNotMatch(src, /i < 8 &&/);
});
