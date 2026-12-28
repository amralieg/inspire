// REQ-059: the generated-pages walk fails a page that carries an internal term. Planted must-fail: a spec that never fails is not caught.
import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec, jargonIn } from '../walk059.mjs';
test.after(closeBrowser);
const good = '<h1>Revenue at stake</h1><p>The model reads your orders table and ranks the customers who are most likely to leave this quarter, so you can act first.</p>';
const bad = good.replace('The model', 'Revenue (AI Enhanced Discovery reads it). The model');
const pages = (a) => ({ ...a, session: '1' });
test('REQ-059 must-keep: the term list catches the Amr example and the rc7 strings and passes plain copy', () => {
  assert.deepEqual(jargonIn('Revenue (AI Enhanced Discovery reads it)').map((s) => s.split(':')[0]), ['mode_name_on_run_output']);
  assert.deepEqual(jargonIn('Filter Business Tables batch 1 depth0 attempt1').map((s) => s.split(':')[0]), ['step_code']);
  assert.deepEqual(jargonIn('Revenue at stake over the next quarter'), []);
});
test('REQ-059 must-keep: the real spec passes plain pages and fails a page with the internal term', async () => {
  const page = async (html) => expectOn({ ...spec, expect: (p, a) => spec.expect({ ...p, goto: async () => {}, url: () => 'http://fixture.test/#/', waitForTimeout: async () => {}, locator: () => ({ innerText: async () => html.replace(/<[^>]+>/g, ' ') }) }, a) }, html, pages({}));
  assert.deepEqual(await page(good), []);
  assert.ok((await page(bad)).some((f) => /mode_name_on_run_output/.test(f)));
});
test('REQ-059 planted must-fail: a spec that never fails does not catch the term', async () => {
  assert.deepEqual(await expectOn({ ...spec, expect: async () => [] }, bad, pages({})), []);
});
