import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const source = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';

function boot() {
  const handlers = {};
  const store = new Map();
  const root = { children: [], innerHTML: '' };
  const state = { reloads: 0 };
  const win = { addEventListener: (type, fn) => { handlers[type] = fn; } };
  vm.runInNewContext(source, {
    window: win,
    document: { getElementById: () => root },
    sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    location: { reload: () => { state.reloads += 1; } },
  });
  return { handlers, root, state, win };
}

test('REQ-196: a module that fails to load reloads once, then shows a plain message with Reload, never a blank page', () => {
  const { handlers, root, state, win } = boot();
  assert.equal(typeof handlers.error, 'function');
  handlers.error({ target: { tagName: 'SCRIPT' } });
  assert.equal(state.reloads, 1);
  assert.equal(root.innerHTML, '');
  handlers.error({ target: { tagName: 'SCRIPT' } });
  assert.equal(state.reloads, 1);
  assert.match(root.innerHTML, /could not finish loading/);
  assert.match(root.innerHTML, />Reload</);
  handlers.error({ target: win });
});

test('REQ-196: an error on an image or on the window itself does not reload the page', () => {
  const { handlers, state, win } = boot();
  handlers.error({ target: { tagName: 'IMG' } });
  handlers.error({ target: win });
  assert.equal(state.reloads, 0);
});
