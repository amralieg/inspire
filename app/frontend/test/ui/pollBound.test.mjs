// REQ-806 item 10, CC-6: every client poller has a bounded rate, goes quiet while the tab is hidden, and stops on unmount.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pollEvery } from '../../src/lib/visiblePoll.js';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');

function fakeDocument() {
  const listeners = new Set();
  const doc = {
    hidden: false,
    addEventListener: (_t, fn) => listeners.add(fn),
    removeEventListener: (_t, fn) => listeners.delete(fn),
    show() { doc.hidden = false; [...listeners].forEach((fn) => fn()); },
    size: () => listeners.size,
  };
  globalThis.document = doc;
  return doc;
}

test('pollEvery: one call per period, none while hidden, one at once on show, none after stop', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const doc = fakeDocument();
  let calls = 0;
  const stop = pollEvery(() => { calls++; }, 1000);
  for (let i = 0; i < 3; i++) { t.mock.timers.tick(1000); await new Promise((r) => setImmediate(r)); }
  assert.equal(calls, 3, 'a visible tab reads once per period');
  doc.hidden = true;
  for (let i = 0; i < 60; i++) { t.mock.timers.tick(1000); await new Promise((r) => setImmediate(r)); }
  assert.equal(calls, 3, 'a hidden tab makes no request in a minute');
  doc.show(); await new Promise((r) => setImmediate(r));
  assert.equal(calls, 4, 'showing the tab reads once at once');
  stop();
  t.mock.timers.tick(10000); await new Promise((r) => setImmediate(r));
  assert.equal(calls, 4, 'no read after unmount');
  assert.equal(doc.size(), 0, 'the visibility listener is removed');
});

test('pollEvery: a slow read is never overlapped', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  fakeDocument();
  let calls = 0; let release;
  const stop = pollEvery(() => { calls++; return new Promise((r) => { release = r; }); }, 1000);
  t.mock.timers.tick(10000); await new Promise((r) => setImmediate(r));
  assert.equal(calls, 1, 'ten periods behind one slow read start one request');
  release(); await new Promise((r) => setImmediate(r));
  t.mock.timers.tick(1000); await new Promise((r) => setImmediate(r));
  assert.equal(calls, 2);
  stop();
});

// Sweep: a setInterval is either a pure local clock (a counter in state, no request; listed here) or goes through pollEvery.
const LOCAL_CLOCKS = {
  'components/GenieFeed.jsx': 1, 'components/monitor/ArrivingNow.jsx': 1, 'components/BusyNote.jsx': 1, 'components/BuildStarting.jsx': 1,
  'components/startWizard/CatalogGrid.jsx': 1, 'components/startWizard/PlanStep.jsx': 1, 'components/RunStatus.jsx': 1,
  'pages/ImplementPage.jsx': 1, 'pages/ImplementWizard.jsx': 2,
};
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.(jsx?|mjs)$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
test('no client setInterval makes a request unless it goes through pollEvery', () => {
  const seen = {};
  for (const f of files(src)) {
    if (f.endsWith('visiblePoll.js')) continue;
    const n = (fs.readFileSync(f, 'utf8').match(/\bsetInterval\(/g) || []).length;
    if (n) seen[path.relative(src, f)] = n;
  }
  assert.deepEqual(seen, LOCAL_CLOCKS, 'an interval outside the local-clock list must use pollEvery');
});

test('every pollEvery caller keeps the stop function (return it or assign it)', () => {
  const bad = [];
  for (const f of files(src)) {
    if (f.endsWith('visiblePoll.js')) continue;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(.*)\bpollEvery\(/gm)) {
      if (/^import|^\s*\}?\s*from/.test(m[1])) continue;
      if (!/(return|=|\?)\s*$/.test(m[1])) bad.push(`${path.relative(src, f)}: ${m[0].trim()}`);
    }
  }
  assert.deepEqual(bad, []);
});
