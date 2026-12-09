// REQ-516 (wireframe A7): each Review row is the compact old card. Fail-first contract:
// (1) row height 140-192px (RC11K3-K05-02: the Edit strip made the value box 24px taller) at 1440 for a 2-line statement; (2) the score box is uncoloured, the value box is filled with the primary token with white text >= 4.5:1 in light and dark;
// (3) badges, chips, domain line, Build MVP and Generate docs live in the row; (4) "How we got this number" and the four build flags live in the reader, not in the row;
// (5) no sideways scroll at 390 and 1280; (6) a long title wraps (no ellipsis) and an Arabic name is dir=auto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, setDark, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const LONG = 'Predict which long-standing loyalty members are likely to lapse in the next two quarters so the retention team can step in before the offers stop working';
const STATEMENT = 'Stores run out of one in twelve fast-moving items each week, and the team only sees it after the shelves are already empty, so lost sales pile up on the very items that drive most of the revenue and shoppers switch to rivals.';
const ARABIC = 'رصد احتيال المرتجعات عند الصندوق قبل خروج العميل';
const NAMES = { 'N01-U01': LONG, 'N01-U02': ARABIC };
const edited = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => (
  { ...u, Statement: STATEMENT, description: STATEMENT, meets_quality_bar: 'Y', best_of_best: 'Y', best_of_best_rank: '1', ...(NAMES[u.No] ? { Name: NAMES[u.No], use_case: NAMES[u.No] } : {}) })) })) };
const PARTS = [{ id: 'data', label: 'Fraud losses avoided', verb: 'REDUCE COST', amount: 2000000, per_group: true, inputs: [
  { id: 'records', label: 'fraud cases a year', kind: 'count', value: 2400, source: 'data' }, { id: 'avoided', label: 'share avoided', kind: 'pct', value: 30, source: 'estimate' }] }];
const YEARLY = { verb: 'REDUCE COST', period: 'Per Year', estimated: false, calculated: true, currency: 'USD', total: { unit: 'USD', amount: 2000000 }, parts: PARTS,
  case_noun: 'fraud case', attribution_pct: 40, saved_by: 'sara@example.com', saved_at: '2026-11-20T10:42:00Z', version: 3, stale: false };
const ANSWER = { version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 40, drivers: {}, calculated: true }, yearly: YEARLY, saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false };
const entry = (status, verb, amount) => (status === 'none' ? { status, verb: null, amount: null, currency: null } : { status, verb, amount, currency: 'USD' });
const TOTALS = {
  run: { totals: [{ currency: 'USD', amount: 2000000, calculated: 2000000, estimated: 0 }], n: 6, n_calculated: 1, n_estimated: 0, n_none: 5, by_verb: [{ currency: 'USD', verb: 'REDUCE COST', amount: 2000000 }] },
  use_cases: { 'N01-U01': entry('calculated', 'REDUCE COST', 2000000), 'N01-U02': entry('none'), 'N01-U03': entry('none'), 'N01-U04': entry('none'), 'N02-U01': entry('none'), 'N02-U02': entry('none') },
};
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: { 'N01-U01': ANSWER } }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/implement/usecase-assets', (_req, res) => res.json({ use_cases: { 'N01-U01': { app: true, dashboard: false, lakebase: true, genie: false } } }));
}
async function openReview(width = 1440, height = 900) {
  const ui = await openUi('results', { ...REVIEW_STATE, results: edited }, '', { mount });
  await ui.page.setViewportSize({ width, height });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  await ui.page.locator('[data-use-case-row][data-use-case-no="N01-U01"] [data-value-yearly]').waitFor({ timeout: 15000 });
  return { ui, page: ui.page, list, row: (no) => list.locator(`[data-use-case-row][data-use-case-no="${no}"]`) };
}
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
// A tinted fill (rgba) is flattened over the surface before the contrast is read.
const flat = (s, surface) => { const a = (s.match(/[\d.]+/g) || [])[3]; const [c, u] = [rgb(s), rgb(surface)]; return a === undefined ? c : c.map((v, i) => v * Number(a) + u[i] * (1 - Number(a))); };
const lum = ([r, g, b]) => { const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const paints = (loc) => loc.evaluate((e) => {
  const probe = document.createElement('i'); probe.style.color = 'var(--color-primary)'; document.body.appendChild(probe);
  const primary = getComputedStyle(probe).color; probe.style.color = 'var(--color-surface)'; const surface = getComputedStyle(probe).color; probe.remove();
  const q = (sel) => e.querySelector(sel);
  return { bg: getComputedStyle(e).backgroundColor, primary, surface, text: q('[data-value-amount]') ? getComputedStyle(q('[data-value-amount]')).color : null,
    verb: q('[data-value-verb]') ? getComputedStyle(q('[data-value-verb]')).color : null };
});

test('DIAG516', async () => {
  const { ui, list } = await openReview();
  try {
    const d = await list.locator('[data-use-case-row]').evaluateAll((els) => els.map((r) => ({ no: r.getAttribute('data-use-case-no'), h: Math.round(r.getBoundingClientRect().height), txt: r.innerText.replace(/\s+/g, ' ').slice(0, 260), ctl: [...r.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]')].map((c) => c.tagName + ':' + (c.getAttribute('aria-label') || c.getAttribute('data-value-box-state') || c.innerText || c.title || '').replace(/\s+/g, ' ').slice(0, 40)) })));
    assert.fail('DIAG516 ' + JSON.stringify(d));
  } finally { await ui.close(); }
});

