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
test('the dialog stepper allows every page and waits for a disabled Next instead of stopping', () => {
  assert.match(src, /STEP_LIMIT = (1[4-9]|[2-9]\d)/);
  assert.doesNotMatch(src, /i < 8 && !seen/);
  assert.doesNotMatch(src, /isEnabled\(\)\.catch\(\(\) => false\)\)\) break/);
});
