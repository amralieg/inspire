import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-VIBE-SERVES: a vibe on a built version replaces the live App in place, a first build does not', async () => {
  const { vibeInPlace } = await import('../lifecyclePlan.mjs');
  const spec = { use_case_id: 'U1', vibes: 'Add a Risk column' };
  assert.equal(vibeInPlace(spec, true).vibe_previous, 'remove');
  assert.equal('vibe_previous' in vibeInPlace(spec, false), false);
  assert.equal('vibe_previous' in vibeInPlace({ use_case_id: 'U1' }, true), false);
});

test('REQ-VIBE-SERVES: the uninstall spec carries no vibe, which the server refuses with Uninstall All', async () => {
  const { uninstallSpec } = await import('../lifecyclePlan.mjs');
  const out = uninstallSpec({ use_case_id: 'U1', vibes: 'x', vibe_previous: 'remove', outputs: { app: true } });
  assert.deepEqual(out, { use_case_id: 'U1', outputs: { app: true }, removed_outputs: { app: 'delete', dashboard: 'delete', genie_space: 'delete', alert: 'delete' }, uninstall: true });
});

test('REQ-VIBE-SERVES: lifecycle.mjs builds every spec through the in-place and uninstall helpers', () => {
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /vibeInPlace\(\{ use_case_id/);
  assert.equal((src.match(/uninstallSpec\(specOf\(\)\)/g) || []).length, 2);
  assert.equal(/\.\.\.specOf\(\), uninstall: true/.test(src), false);
});

test('REQ-VIBE-SERVES: walk479 uninstalls through the same helper', () => {
  const src = readFileSync(new URL('../walk479.mjs', import.meta.url), 'utf8');
  assert.match(src, /uninstallSpec\(spec\(\)\)/);
  assert.equal(/\.\.\.spec\(\), uninstall: true/.test(src), false);
});
