// REQ-441a: a bulk value run started from the Results bar calculates use cases in parallel, four workers to start.
// Runs the real provider (valueBulkRun.jsx): start() is called with six use cases and a worker that records how many are in flight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req441a-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { ValueBulkRunProvider, useValueBulkRun } from './src/lib/valueBulkRun.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

// The provider hands out start(); the worker is a gate the test opens one use case at a time.
async function startRun(count) {
  let api = null;
  const Probe = () => { api = b.useValueBulkRun(); return null; };
  b.renderToStaticMarkup(b.createElement(b.ValueBulkRunProvider, null, b.createElement(Probe)));
  const state = { inFlight: 0, peak: 0, begun: 0, gates: [] };
  const worker = (item) => new Promise((resolve) => {
    state.inFlight += 1; state.begun += 1; state.peak = Math.max(state.peak, state.inFlight);
    state.gates.push(() => { state.inFlight -= 1; resolve({ yearly: { amount: 1 } }); });
    void item;
  });
  const quietly = console.error; console.error = () => {};
  try { api.start({ sessionId: '7', items: Array.from({ length: count }, (_, i) => ({ id: `U${i}` })), worker }); } finally { console.error = quietly; }
  await new Promise((r) => setTimeout(r, 30));
  return state;
}
const drain = async (state) => { while (state.gates.length) { state.gates.shift()(); await new Promise((r) => setTimeout(r, 5)); } };

test('REQ-441a must-keep: six ticked use cases start four at once, never more than four, and the other two follow', async () => {
  const state = await startRun(6);
  assert.equal(state.begun, 4, 'four workers start together');
  await drain(state);
  assert.equal(state.begun, 6);
  assert.equal(state.peak, 4);
});

test('REQ-441a: use cases that join a running run through enqueue share its four workers, never eight', async () => {
  let api = null;
  const Probe = () => { api = b.useValueBulkRun(); return null; };
  b.renderToStaticMarkup(b.createElement(b.ValueBulkRunProvider, null, b.createElement(Probe)));
  const state = { inFlight: 0, peak: 0, begun: 0, gates: [] };
  const worker = () => new Promise((resolve) => {
    state.inFlight += 1; state.begun += 1; state.peak = Math.max(state.peak, state.inFlight);
    state.gates.push(() => { state.inFlight -= 1; resolve({ yearly: { amount: 1 } }); });
  });
  const quietly = console.error; console.error = () => {};
  try {
    api.start({ sessionId: '7', items: Array.from({ length: 4 }, (_, i) => ({ id: `A${i}` })), worker });
    await new Promise((r) => setTimeout(r, 30));
    api.enqueue({ sessionId: '7', items: Array.from({ length: 4 }, (_, i) => ({ id: `B${i}` })), worker });
  } finally { console.error = quietly; }
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(state.begun, 4, 'the joined use cases wait while four are in flight');
  await drain(state);
  assert.equal(state.begun, 8);
  assert.equal(state.peak, 4);
});
