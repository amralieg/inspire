// c21 ui6 chunks 4-5: results#15, runs#28, results#5/docs#2, runs#31, docs#1, home#9 (static markup, no browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'c22ui6-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
      export { default as ValueMap } from './src/components/results/ValueMap.jsx';
      export { default as ValueBox } from './src/components/ValueBox.jsx';
      export { default as RunHeader } from './src/components/results/RunHeader.jsx';
      export { RunValueLine } from './src/components/ValueTotalsPanel.jsx';
      export { ARCHIVE_VIEWS } from './src/lib/useCaseArchive.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));

test('results#15: unvalued map points are at least 24 px across and the "No value" label sits clear of the score-0 point', () => {
  const useCases = [{ No: '1', Name: 'A', Domain: 'D', _domain: 'D', inspire_score: 0 }, { No: '2', Name: 'B', _domain: 'D', inspire_score: 5 }];
  const out = html(b.ValueMap, { useCases, valueTotals: { use_cases: {} } });
  const circles = [...out.matchAll(/<circle[^>]*data-map-point[^>]*>/g)].map((m) => m[0]);
  assert.ok(circles.length >= 2);
  const radii = circles.map((c) => Number(/ r="([\d.]+)"/.exec(c)[1]));
  assert.ok(Math.min(...radii) >= 12, `min radius ${Math.min(...radii)} gives a hit area under 24 px`);
  const cx0 = Math.min(...circles.map((c) => Number(/ cx="([\d.]+)"/.exec(c)[1])));
  const label = /<text x="([\d.]+)"[^>]*text-anchor="end"[^>]*>No value</.exec(out);
  assert.ok(label, 'No value axis label present');
  assert.ok(Number(label[1]) <= cx0 - Math.min(...radii), `label ends at ${label[1]}, the point starts at ${cx0 - Math.min(...radii)}`);
});

test('REQ-1225: with valued and unvalued points mixed, every point is at least 24 px, names its domain, keeps its focus outline, and the "No value" label clears the unvalued point', () => {
  const useCases = [{ No: '1', Name: 'A', _domain: 'Orders', inspire_score: 0 }, { No: '2', Name: 'B', _domain: 'Finance', inspire_score: 6 }, { No: '3', Name: 'C', _domain: 'Orders', inspire_score: 8 }];
  const out = html(b.ValueMap, { useCases, valueTotals: { use_cases: { 2: { amount: 2e6 }, 3: { amount: 5e5 } } } });
  const circles = [...out.matchAll(/<circle[^>]*data-map-point[^>]*>/g)].map((m) => m[0]);
  assert.equal(circles.length, 3);
  for (const c of circles) {
    assert.ok(Number(/ r="([\d.]+)"/.exec(c)[1]) >= 12, c);
    assert.doesNotMatch(c, /outline:\s*none/);
  }
  const point = (no) => circles.find((c) => c.includes(`data-use-case-no="${no}"`));
  assert.match(point('1'), /aria-label="[^"]*Orders/);
  assert.match(point('2'), /aria-label="[^"]*Finance/);
  const cx0 = Number(/ cx="([\d.]+)"/.exec(point('1'))[1]);
  const label = /<text x="([\d.]+)"[^>]*text-anchor="end"[^>]*>No value</.exec(out);
  assert.ok(label, 'No value axis label present');
  assert.ok(Number(label[1]) <= cx0 - 12);
});

test('results#5 / docs#2: Active and Archived both carry an icon', () => {
  assert.equal(b.ARCHIVE_VIEWS.length, 2);
  for (const v of b.ARCHIVE_VIEWS) assert.ok(v.icon, `${v.id} has an icon`);
  assert.notEqual(b.ARCHIVE_VIEWS[0].icon, b.ARCHIVE_VIEWS[1].icon);
});

test('runs#28 / docs#1: value tiles are red (REQ-631); the empty tile is an outlined neutral button, never red', () => {
  const none = html(b.ValueBox, { canCalculate: true, onCalculate() {} });
  assert.match(none, /data-value-box-state="none"/);
  assert.doesNotMatch(none, /db-red|primary-solid|bg-error/);
  for (const verb of ['AVOID RISK', 'REDUCE COST']) {
    const tile = html(b.ValueBox, { summary: { status: 'calculated', verb, currency: 'USD', amount: 1e6 }, inset: true });
    assert.match(tile, /data-value-box=""/);
    assert.match(tile.match(/<div data-value-box[^>]*>/)[0], /db-red/, `${verb} tile`);
  }
});

test('runs#31: the run heading shows the catalog title once as visible text', () => {
  const out = html(b.RunHeader, { title: 'Acme Use Cases Catalog', business: 'Acme', dateText: '', stats: [], counts: {}, value: null });
  const visible = out.replace(/<[^>]*(sr-only)[^>]*>.*?<\/[^>]+>/g, '').replace(/<[^>]+>/g, '|');
  assert.equal((visible.match(/Acme Use Cases Catalog/g) || []).length, 1);
});

test('home#9: a run with no value is one muted text line, no repeated "Business value at stake" box', () => {
  const none = html(b.RunValueLine, { value: { totals: [], n: 2, n_calculated: 0, n_estimated: 0 } });
  assert.doesNotMatch(none, /Business value at stake/);
  assert.doesNotMatch(none, /data-run-value-box/);
  assert.match(none, /Not calculated/);
});

// C38-C02r2r1-06 (T-RES-11): a two-currency run reads the same per-currency totals in the header as in the Overview, never one converted sum.
test('T-RES-11: the run header shows each currency total, not one converted figure', () => {
  const value = { totals: [{ currency: 'GBP', amount: 1.34e6, calculated: 1.34e6, estimated: 0 }, { currency: 'USD', amount: 536e3, calculated: 536e3, estimated: 0 }], currency: 'GBP', rates: { USD: 0.8 }, rates_source: 'today', n: 2, n_calculated: 2, n_estimated: 0 };
  const out = html(b.RunHeader, { title: 'T', business: 'B', dateText: '', stats: [], counts: {}, value }).replace(/<[^>]+>/g, '|');
  assert.match(out, /1\.3M/); assert.match(out, /536K/);
  assert.doesNotMatch(out, /at today|average rates|1\.[78]\dM|1\.8M/);
});
