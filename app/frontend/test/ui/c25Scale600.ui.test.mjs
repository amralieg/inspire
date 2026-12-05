// REQ-619 (RC11J-scale600-02): the Use cases tab of a 600 use case run renders every row and shows the last row's title within 3 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const N = 600;
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const NO_VALUE = { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [] }, use_cases: {} };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(i + 1).padStart(3, '0')}-U01`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}`, inspire_score: String(1 + (i % 9)) }));
const RESULTS = { ...REVIEW_RESULTS, domains: [{ ...REVIEW_RESULTS.domains[0], use_cases: many }] };

function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(NO_VALUE));
}

test('the Use cases tab of a 600 use case run shows the last row title within 3 s (REQ-619 d)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
    await ui.page.evaluate(() => { window.__lt = []; window.__mu = []; new MutationObserver((ms) => window.__mu.push(ms.slice(0, 50).map((m) => m.type[0] + (m.attributeName || '') + '@' + (m.target.nodeType === 1 ? m.target.tagName + '.' + String(m.target.className).slice(0, 25) + '#' + (m.target.getAttribute('data-use-case-no') || m.target.getAttribute('role') || '') : '#t')).filter((v, i, a) => a.indexOf(v) === i).join('|') + ' ' + Math.round(performance.now()) + ':' + ms.length + ':' + ms.filter((m) => m.type === 'childList').length + ':' + ms.filter((m) => m.type === 'attributes').length + ':' + ms.filter((m) => m.type === 'characterData').length)).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.startTime) + ':' + Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); });
    const cdp = await ui.page.context().newCDPSession(ui.page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 50 }); await cdp.send('Profiler.start');
    const start = Date.now();
    await list.getByText('Scale case 600', { exact: true }).first().waitFor({ state: 'attached', timeout: 30000 });
    console.log('SCALE600_ATTACHED', Date.now() - start);
    await list.getByText('Scale case 600', { exact: true }).first().scrollIntoViewIfNeeded();
    const ms = Date.now() - start;
    const { profile } = await cdp.send('Profiler.stop'); const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n])); profile.samples.forEach((id, i) => { const n = byId.get(id); const k = n.callFrame.functionName + '@' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber; self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0) / 1000); });
    const par = new Map(); profile.nodes.forEach((n) => (n.children || []).forEach((c) => par.set(c, n.id))); const sets = new Map(); profile.nodes.filter((n) => /dispatchSetState|dispatchReducerAction/.test(n.callFrame.functionName)).forEach((n) => { const ch = []; let id = par.get(n.id); while (id && ch.length < 5) { const f = byId.get(id).callFrame; ch.push(f.functionName + '@' + f.url.split('/').pop().split('?')[0] + ':' + f.lineNumber); id = par.get(id); } const k = ch.join(' < '); sets.set(k, (sets.get(k) || 0) + 1); });
    console.log('SCALE600_SETS', JSON.stringify([...sets]));
    console.log('SCALE600_PROF', JSON.stringify([...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => k + '=' + Math.round(v))));
    console.log("SCALE600_MS", ms, JSON.stringify(await ui.page.evaluate(() => ({ lt: window.__lt, mu: window.__mu, now: Math.round(performance.now()), rows: document.querySelectorAll("[data-use-case-row]").length, nodes: document.querySelectorAll("*").length, st: document.querySelector("[aria-label=\"Use case list\"]").scrollTop }))));
    assert.ok(await list.locator('[data-use-case-row]').count() >= 1);
    assert.ok(ms < 3000, `the last row's title shows ${ms} ms after the first row`);
  } finally { await ui.close(); }
});
