import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { visit } from '../rowwalk.mjs'; import { spec, EXPECTED_CLIPBOARD } from '../walk1123perm.mjs';
// REQ-1123: the permission-dialog walk is FAIL (never a silent PASS) when the dialog, the scrollable statement box or the clipboard text is missing or wrong.
test.after(closeBrowser);
test('REQ-1123_perm: no dialog is a failure', async () => { assert.ok((await expectOn(spec, '<p>none</p>')).length > 0); });
test('REQ-1123_perm: a statement box that does not overflow or scroll is a failure', async () => {
  const html = '<div data-permission-dialog><div data-permission-box style="max-height:224px"><pre data-permission-statements>one</pre></div><button>Copied</button></div>';
  const f = await expectOn(spec, html);
  assert.ok(f.some((x) => /overflow|scroll/.test(x)), f.join(' | '));
});
test('REQ-1123_perm: the expected clipboard text is one statement per line, each ending in a semicolon', () => {
  const lines = EXPECTED_CLIPBOARD.split('\n'); assert.equal(lines.length, 14); assert.ok(lines.every((l) => l.startsWith('GRANT SELECT') && l.endsWith(';')));
});
test('REQ-1123_perm: declares route and no required args', () => { assert.equal(spec.route({}), '/#/start'); assert.deepEqual(spec.needs, []); });
test('REQ-1123_perm: the row runner calls the spec prepare hook before it opens the page', async () => {
  const order = []; const page = { goto: async (u) => order.push(`goto ${u}`) };
  await visit(page, { route: () => '/#/start', prepare: async () => order.push('prepare') }, {}, 'http://app');
  assert.deepEqual(order, ['prepare', 'goto http://app/#/start']);
});
