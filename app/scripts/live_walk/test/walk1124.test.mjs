// REQ-1124: a generated App opens in Genie full-screen; the Work walk must switch to Screen and open Work before it looks for Work rows.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walk1124.mjs';
// A page whose Work link exists only after the Screen switch was clicked (as in the built App: Genie first, Work on Screen).
const fakePage = (genieFirst) => {
  const log = []; let onScreen = !genieFirst;
  const el = (name, { visible, count = 1, pressed, click }) => ({ first() { return this; }, count: async () => count, isVisible: async () => visible(), getAttribute: async () => pressed?.(), click: async () => { log.push(name); click?.(); }, });
  const page = {
    log,
    locator: (sel) => (sel === '[data-mode="screen"]' ? el('screen', { visible: () => true, pressed: () => String(onScreen), click: () => { onScreen = true; } }) : el(sel, { visible: () => false, count: 0 })),
    getByRole: (role) => (role === 'link' ? el('work', { visible: () => onScreen }) : el(role, { visible: () => false })),
    waitForLoadState: async () => {}, waitForTimeout: async () => {},
  };
  return page;
};
test('REQ-1124: a Genie-first App gets the Screen switch clicked, then Work', async () => {
  const p = fakePage(true); await spec.steps(p);
  assert.deepEqual(p.log, ['screen', 'work']);
});
test('REQ-1124: an App already on Screen goes straight to Work', async () => {
  const p = fakePage(false); await spec.steps(p);
  assert.deepEqual(p.log, ['work']);
});
test('REQ-1124: a walk row records the served asset file names', async () => {
  const { servedAssets } = await import('../rowwalk.mjs');
  const page = { evaluate: async (fn) => { globalThis.document = { querySelectorAll: () => [{ src: 'https://h/assets/index-AbC.js?x=1' }, { href: 'https://h/assets/index-Q.css' }, { src: 'https://h/assets/index-AbC.js' }] }; try { return fn(); } finally { delete globalThis.document; } } };
  assert.deepEqual(await servedAssets(page), ['index-AbC.js', 'index-Q.css']);
});
