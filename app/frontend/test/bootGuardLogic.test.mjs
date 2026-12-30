import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const GUARD = readFileSync(fileURLToPath(new URL('../../shared/bootGuard.js', import.meta.url)), 'utf8');

function boot(store = {}) {
  const listeners = {};
  const children = [];
  const root = { hasChildNodes: () => children.length > 0, appendChild: (c) => children.push(c) };
  const el = (tag) => ({ tagName: tag, style: {}, children: [], setAttribute() {}, appendChild(c) { this.children.push(c); }, addEventListener() {} });
  const reloads = [];
  const win = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    setInterval: () => 1,
    clearInterval: () => {},
    location: { reload: () => reloads.push(Date.now()) },
  };
  const ctx = {
    window: win,
    document: { getElementById: () => root, body: root, createElement: el },
    sessionStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    performance: { getEntriesByType: () => [], setResourceTimingBufferSize() {} },
    Date, Number, String,
  };
  vm.runInNewContext(GUARD, ctx);
  return { listeners, children, reloads };
}

const scriptError = { target: { tagName: 'SCRIPT' } };

test('REQ-196: an aborted module load reloads once by itself, never leaving a blank page', () => {
  const b = boot();
  b.listeners.error(scriptError);
  assert.equal(b.reloads.length, 1);
  assert.equal(b.children.length, 0);
});

test('REQ-196: a second failure inside the reload window shows the plain message with a Reload button and does not reload again', () => {
  const store = {};
  boot(store).listeners.error(scriptError);
  const b = boot(store);
  b.listeners.error(scriptError);
  assert.equal(b.reloads.length, 0);
  assert.equal(b.children.length, 1);
  const card = b.children[0];
  assert.match(card.children[0].textContent, /could not finish loading/);
  assert.equal(card.children[1].textContent, 'Reload');
});

test('REQ-196: a failure after the app mounted is ignored', () => {
  const b = boot();
  b.children.push({});
  b.listeners.error(scriptError);
  assert.equal(b.reloads.length, 0);
});
