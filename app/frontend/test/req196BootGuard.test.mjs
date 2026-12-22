// REQ-196: a page load that a network change aborts must never end blank. The real shared/bootGuard.js runs here in a fake DOM:
// the first failed boot reloads once, the second inside the window shows a plain message with Reload and does not reload again,
// and a mounted app is never touched. must-fail: a temp copy of the guard with the once-per-window check removed (reload loop) and
// one with no message are caught by the same checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const REAL = fs.readFileSync(new URL('../../shared/bootGuard.js', import.meta.url), 'utf8');
const noLoop = REAL.replace('if (Date.now() - lastReload() < RELOAD_WINDOW_MS) return false;', '');
const noMessage = REAL.replace('if (!reloadOnce()) showMessage();', 'reloadOnce();');

function boot(source, { mounted = false, storage = {} } = {}) {
  const listeners = {};
  const children = [];
  const root = { hasChildNodes: () => mounted || children.length > 0, appendChild: (c) => children.push(c) };
  const el = (tag) => ({ tagName: tag, style: {}, children: [], setAttribute() {}, addEventListener() {}, appendChild(c) { this.children.push(c); } });
  const state = { reloads: 0 };
  const window = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    location: { reload: () => { state.reloads += 1; } },
    setInterval: () => 1, clearInterval: () => {},
  };
  const ctx = {
    window, performance: { getEntriesByType: () => [], setResourceTimingBufferSize() {} }, Date,
    sessionStorage: { getItem: (k) => storage[k] ?? null, setItem: (k, v) => { storage[k] = v; } },
    document: { getElementById: () => root, body: root, createElement: el },
  };
  vm.runInNewContext(source, ctx);
  const abort = () => listeners.error({ target: { tagName: 'SCRIPT' } });
  return { abort, state, children, storage };
}

const scenario = (source) => {
  const storage = {};
  const first = boot(source, { storage }); first.abort();
  const second = boot(source, { storage }); second.abort();
  return { first, second };
};

test('must-keep: first aborted boot reloads once, the second shows the message with a Reload button and no further reload', () => {
  const { first, second } = scenario(REAL);
  assert.equal(first.state.reloads, 1);
  assert.equal(first.children.length, 0, 'no message while one reload can still recover');
  assert.equal(second.state.reloads, 0, 'no reload loop');
  assert.equal(second.children.length, 1, 'a message card is shown, never a blank page');
  const [text, button] = second.children[0].children;
  assert.match(text.textContent, /network connection changed/);
  assert.equal(button.textContent, 'Reload');
});

test('must-keep: a mounted app is never reloaded or covered', () => {
  const g = boot(REAL, { mounted: true }); g.abort();
  assert.equal(g.state.reloads, 0);
  assert.equal(g.children.length, 0);
});

test('must-fail: a guard without the once-per-window check loops, and the check catches it', () => {
  const { second } = scenario(noLoop);
  assert.equal(second.state.reloads, 1, 'planted loop reloads on the second failure too');
  assert.notEqual(second.state.reloads, 0);
});

test('must-fail: a guard that never shows the message leaves a blank page, and the check catches it', () => {
  const { second } = scenario(noMessage);
  assert.equal(second.children.length, 0, 'planted guard leaves the page blank');
});
