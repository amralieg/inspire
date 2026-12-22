// REQ-554 (Amr P004): "encourage customers to build more apps, more use cases": once a use case is built the header nudges to the next best unbuilt one.
// Runs the real ranking (buildNext.js) and the real nudge component. Planted must-fail: each is re-run on a mutated copy of its source and the check must reject it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const require = createRequire(import.meta.url);
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

async function load(mutation) {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r554-')), 'b.cjs');
  const plugin = { name: 'mutate', setup(b) {
    if (!mutation) return;
    b.onLoad({ filter: mutation.file }, (a) => {
      const text = readFileSync(a.path, 'utf8');
      assert.ok(text.includes(mutation.from), `mutation anchor missing: ${mutation.from}`);
      return { contents: text.replace(mutation.from, mutation.to), loader: a.path.endsWith('.jsx') ? 'jsx' : 'js' };
    });
  } };
  await build({ stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Nudge, { nudgeKey } from './src/components/NextBuildNudge.jsx'; import * as BN from './src/lib/buildNext.js'; export { React, renderToStaticMarkup, Nudge, nudgeKey, BN };", resolveDir: root, loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin] });
  return require(outfile);
}

const measured = (high) => JSON.stringify({ status: 'measured', value_low: high / 2, value_high: high, currency: 'USD' });
const uc = (id, name, high) => ({ 'No': id, 'Use Case ID': id, id, 'Name': name, use_case: name, name_with_technique: name, value_estimate: measured(high), inspire_score: '7' });
const CASES = [uc('N01-U01', 'Predict churn', 6000), uc('N01-U02', 'Score upsell', 2000), uc('N02-U01', 'Track stock outs', 9000)];

const ok = ({ React, renderToStaticMarkup, Nudge, nudgeKey, BN }) => {
  store.clear();
  const rows = BN.buildItems(CASES, { 'N01-U01': 'ready' });
  const plan = BN.buildNextOf(rows);
  assert.ok(plan.live >= 1, 'one use case is live');
  assert.equal(plan.next[0].id, 'N02-U01', 'the nudge points at the highest-value unbuilt use case');
  assert.ok(plan.next.every((r) => !r.built), 'a built use case is never suggested');
  const html = (next, runKey = 'Acme') => renderToStaticMarkup(React.createElement(Nudge, { next, runKey, onOpen: () => {} }));
  const shown = html(plan.next[0]);
  assert.match(shown, /data-next-build-nudge/);
  assert.match(shown, /Next best use case to build: Track stock outs/);
  assert.match(shown, /data-next-build-open="N02-U01"/);
  assert.equal(html(null), '', 'nothing to suggest, nothing shown');
  store.set(nudgeKey('Acme'), '1');
  assert.equal(html(plan.next[0]), '', 'a dismissed nudge stays gone for that run');
  assert.match(html(plan.next[0], 'Other run'), /data-next-build-nudge/, 'dismissal is per run');
};

test('REQ-554 must-keep: the real ranking and nudge point at the best unbuilt use case, hide when empty or dismissed', async () => { ok(await load()); });
test('REQ-554 call site: App passes the nudge to the Header only once a build is live', () => {
  assert.match(readFileSync(path.join(root, 'src/App.jsx'), 'utf8'), /nudgePlan\?\.live && nudgePlan\.next\[0\]/);
  assert.match(readFileSync(path.join(root, 'src/components/Header.jsx'), 'utf8'), /<NextBuildNudge next=\{nextBuild\}/);
});
test('REQ-554 must-fail: a nudge that ignores dismissal, or a ranking that suggests the lowest value, is caught', async () => {
  const noDismiss = await load({ file: /NextBuildNudge\.jsx$/, from: 'if (gone || !next?.id) return null;', to: 'if (!next?.id) return null;' });
  assert.throws(() => ok(noDismiss), /dismissed nudge stays gone|dismissal/);
  const lowest = await load({ file: /buildNext\.js$/, from: 'return b.est.high - a.est.high;', to: 'return a.est.high - b.est.high;' });
  assert.throws(() => ok(lowest), /highest-value/);
});
