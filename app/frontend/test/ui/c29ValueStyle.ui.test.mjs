// c29_runcard (REQ-576): the value disclaimer shows once at the top of each page, above the first value, and no run or total box has a red fill (REQ-593 B1: the use case value box is red now)
// (no green or amber on red): the box is a neutral card, its status dot has >= 3:1 against it and its amount >= 4.5:1, in light and dark.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, setDark, totalsQueryMissing, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const value = (amount, calc = 0) => ({ totals: [{ currency: 'USD', amount, calculated: calc, estimated: amount - calc }], n: 3, n_calculated: calc ? 1 : 0, n_estimated: calc ? 0 : 1, n_measured: 0, n_none: 0, n_shared: 0 });
const entry = (status, amount) => ({ status, verb: 'REDUCE COST', amount, currency: 'USD' });
const UCS = { 'N01-U01': entry('calculated', 2000000), 'N01-U02': entry('estimated', 500000) };
const RUN = { ...value(2500000, 2000000), excluded: [], by_verb: [] };
const sessionTotals = { run: RUN, use_cases: UCS, run_value: value(2500000) };
const runsTotals = { runs: ['81', '82', '83'].map((sid, i) => ({ session_id: sid, run_value: value(3e6 - i * 1e6, i === 0 ? 3e6 : 0) })), all: value(6e6), truncated: false, cap: 20 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? sessionTotals : runsTotals));
};
const sessions = ['81', '82', '83'].map((sid, i) => ({ session_id: sid, business_name: `Run ${sid}`, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1, usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 2, unread: {}, avg_inspire_score: 6, preview_use_cases: [], use_case_titles: ['A', 'B', 'C'] } }));
const CHOOSE = { sessions, portfolioRuns: [{ runs: '3', businesses: '3' }], portfolioUseCases: [], portfolioMvps: [] };

const rgb = (s) => {
  const nums = (String(s).match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
  if (/^color\(/.test(s)) return nums.slice(0, 3).map((v) => Math.round(v * 255));
  return nums.slice(0, 3);
};
const lum = ([r, g, b]) => { const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const BOXES = '[data-run-value-box], [data-value-box], [data-value-total]';
const DISCLAIMERS = '[data-value-disclaimer], [data-value-footer], [data-value-top]';

// Everything the page measures in the browser: disclaimer count and top, the first value's top, every box's red ancestors, dot and amount contrast inputs.
const probe = (page) => page.evaluate(({ boxes, disclaimers }) => {
  const q = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length);
  const parse = (c) => { const n = (c.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number); return /^color\(/.test(c) ? { rgb: n.slice(0, 3).map((v) => Math.round(v * 255)), a: n[3] ?? 1 } : { rgb: n.slice(0, 3), a: n[3] ?? 1 }; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const p = parse(getComputedStyle(e).backgroundColor); if (p.a > 0.9) return p.rgb; } return [255, 255, 255]; };
  const values = q('[data-run-value-box], [data-value-total], [data-total-amount], [data-value-box], [data-value-line-amount]');
  const firstTop = Math.min(...values.map((el) => el.getBoundingClientRect().top + window.scrollY));
  const disc = q(disclaimers);
  const red = [];
  for (const box of q(boxes).filter((b) => !b.hasAttribute('data-value-box'))) for (let e = box; e && e !== document.body; e = e.parentElement) {
    const p = parse(getComputedStyle(e).backgroundColor);
    if (p.a > 0.5 && p.rgb[0] > p.rgb[1] + 60 && p.rgb[0] > p.rgb[2] + 60) { red.push(`${box.tagName}[${[...box.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',')}] <- ${e.tagName}.${String(e.className).slice(0, 60)} ${p.rgb}`); break; }
  }
  const dots = q('[data-run-dot]').map((dot) => ({ dot: parse(getComputedStyle(dot).backgroundColor).rgb, bg: bgOf(dot.closest(boxes) || dot) }));
  const amounts = q('[data-run-value-total], [data-total-amount], [data-value-amount]').map((el) => ({ fg: parse(getComputedStyle(el).color).rgb, bg: bgOf(el) }));
  return { n: disc.length, discTop: disc.length ? disc[0].getBoundingClientRect().top + window.scrollY : null, firstTop, nValues: values.length, red, dots, amounts };
}, { boxes: BOXES, disclaimers: DISCLAIMERS });

async function check(ui, label, { needDots = false, why = false } = {}) {
  const { page } = ui;
  for (const dark of [false, true]) {
    await setDark(page, dark);
    // REQ-609: the Review header carries the disclaimer in its value card; Why? opens the one full text.
    if (why) { const b = page.getByRole('button', { name: 'Why?' }); if (await b.getAttribute('aria-expanded') === 'false') await b.click(); }
    const p = await probe(page);
    const at = `${label} (dark=${dark})`;
    assert.ok(p.nValues > 0, `${at}: the page shows a value`);
    assert.equal(p.n, 1, `${at}: exactly one disclaimer node, found ${p.n}`);
    if (!why) assert.ok(p.discTop < p.firstTop, `${at}: the disclaimer top ${p.discTop} is above the first value ${p.firstTop}`);
    assert.deepEqual(p.red, [], `${at}: no value box or ancestor has a red fill`);
    if (needDots) assert.ok(p.dots.length > 0, `${at}: a status dot is shown`);
    for (const d of p.dots) assert.ok(contrast(d.dot, d.bg) >= 3, `${at}: dot ${d.dot} on ${d.bg} is ${contrast(d.dot, d.bg).toFixed(2)}:1, needs 3:1`);
    for (const a of p.amounts) assert.ok(contrast(a.fg, a.bg) >= 4.5, `${at}: amount ${a.fg} on ${a.bg} is ${contrast(a.fg, a.bg).toFixed(2)}:1, needs 4.5:1`);
  }
}

test('REQ-576 a: Choose, three run cards with value, one disclaimer at the top, neutral boxes, dots >= 3:1', async () => {
  const ui = await openUi('choose', CHOOSE, '', { mount });
  try {
    await ui.page.locator('[data-run="83"] [data-run-value-box]').waitFor({ timeout: 20000 });
    await check(ui, 'choose', { needDots: true });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-576 b: Results, use cases view and Overview story, one disclaimer at the top, neutral boxes', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-run-header-value] [data-run-value-box]').waitFor({ timeout: 20000 });
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-value-box]').first().waitFor({ timeout: 20000 });
    await check(ui, 'results use cases', { needDots: true, why: true });
    await toView(page, 'Overview');
    await page.locator('[data-value-total]').first().waitFor({ timeout: 20000 });
    await check(ui, 'results overview', { needDots: true, why: true });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-576 c: Implement, one disclaimer at the top above the first value', async () => {
  const ui = await openUi('implement', STUDIO_STATE, '', { mount });
  try {
    await ui.page.locator('[data-run-value], [data-value-line-amount], [data-value-box]').first().waitFor({ timeout: 20000 });
    await check(ui, 'implement');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// GR-3 (Amr: "in the use case page there is a void next to the 2 boxes on the right"): the header grid has one column per card and the figures row has no empty cell.
const NO_VALUE = { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, excluded: [], by_verb: [] }, use_cases: {}, run_value: { totals: [] } };
const mountEmpty = (app) => { mount(app); app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(NO_VALUE)); };
const headerCards = (page) => page.evaluate(() => {
  const grid = document.querySelector('[data-run-header-value]');
  const g = grid.getBoundingClientRect();
  const cards = [...grid.children].map((c) => c.getBoundingClientRect());
  return { n: cards.length, consultant: !!grid.querySelector('[data-consultant-saved]'), gridW: g.width, widths: cards.map((c) => c.width), right: Math.max(...cards.map((c) => c.right)), gridRight: g.right };
});

test('GR-3 1: a run with no value still shows two header cards, the cost saved figure among them', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: mountEmpty });
  try {
    await ui.page.locator('[data-run-header-value]').waitFor({ timeout: 20000 });
    const h = await headerCards(ui.page);
    assert.equal(h.n, 2, 'value and cost saved');
    assert.ok(h.consultant, 'the cost saved card is shown');
  } finally { await ui.close(); }
});

test('GR-3 2: with the consultant card off, the value card takes the whole row', async () => {
  const init = (page) => page.addInitScript(() => localStorage.setItem('inspire_value_enabled', 'false'));
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount, init });
  try {
    await ui.page.locator('[data-run-header-value]').waitFor({ timeout: 20000 });
    const h = await headerCards(ui.page);
    assert.equal(h.n, 1);
    for (const w of h.widths) assert.ok(Math.abs(w - h.gridW) <= 2, `card width ${w} of grid ${h.gridW}`);
  } finally { await ui.close(); }
});

test('GR-3 3: at 1280 px the figures row has no empty cell, its last box ends at the row edge', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    await ui.page.setViewportSize({ width: 1280, height: 900 });
    await toView(ui.page, 'Overview');
    await ui.page.locator('[aria-label="Figures of this run"] [data-stat]').first().waitFor({ timeout: 20000 });
    const f = await ui.page.evaluate(() => {
      const row = document.querySelector('[aria-label="Figures of this run"]');
      const r = row.getBoundingClientRect();
      const boxes = [...row.querySelectorAll('[data-stat]')].map((b) => b.getBoundingClientRect());
      const lines = new Map();
      for (const b of boxes) lines.set(Math.round(b.top), Math.max(lines.get(Math.round(b.top)) || 0, b.right));
      return { rights: [...lines.values()], rowRight: r.right, perLine: [...new Set(boxes.map((b) => Math.round(b.top)))].map((t) => boxes.filter((b) => Math.round(b.top) === t).length) };
    });
    for (const right of f.rights) assert.ok(Math.abs(right - f.rowRight) <= 1, `a line ends at ${right}, the row at ${f.rowRight}`);
    assert.equal(new Set(f.perLine.slice(0, -1)).size <= 1 && f.perLine.at(-1) === f.perLine[0], true, `boxes per line ${f.perLine}`);
  } finally { await ui.close(); }
});

// REQ-631: Red (value), Green (Discovery cost), Blue (score), all along.
test('REQ-631: header cards carry the metric icon tile; the average score and the run totals wear the metric colours', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-run-header-value]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-run-value] [data-metric-tile="value"] svg').count(), 1, 'value card icon tile');
    assert.equal(await page.locator('[data-consultant-saved] [data-metric-tile="saved"] svg').count(), 1, 'cost saved card icon tile');
    await toView(page, 'Overview');
    await page.locator('[data-value-total]').first().waitFor({ timeout: 20000 });
    assert.ok(await page.locator('[data-value-total][data-metric="value"]').count() > 0, 'ValueTotalsPanel totals are value red');
  } finally { await ui.close(); }
  const ui2 = await openUi('choose', CHOOSE, '', { mount });
  try {
    await ui2.page.locator('[data-run="83"] [data-run-value-box]').waitFor({ timeout: 20000 });
    assert.equal(await ui2.page.locator('[data-run="83"] [data-run-value-box][data-metric="value"]').count(), 1, 'RunValueLine box is value red');
    assert.ok(await ui2.page.locator('[data-score-box][data-metric="score"]').count() > 0, 'the average score box is score blue');
  } finally { await ui2.close(); }
});

// T-RES-11: the header shows what the MVPs saved per currency (each on its own) and does not throw on saved chips.
test('T-RES-11: header Saved line renders per currency with saved chips', async () => {
  const saved = { ...value(2500000), saved: [{ kind: 'money', unit: 'USD', amount: 1e6 }, { kind: 'money', unit: 'EUR', amount: 2e6 }] };
  const mountSaved = (app) => {
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ ...sessionTotals, run: { ...RUN, ...saved }, run_value: saved }));
    mount(app);
  };
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: mountSaved });
  try {
    const h = ui.page.locator('[data-run-value] [data-value-headline="saved"]');
    await h.waitFor({ timeout: 20000 });
    assert.match(await h.innerText(), /€2M · \$1M/, 'currencies separated by a dot, not a plus');
  } finally { await ui.close(); }
});

// REQ-609 (Amr: "why I cannot see and edit the consultation cost breakdown"): the Review header's cost saved card opens the hours
// breakdown (use cases, MVPs, documents) with an editable hours-each input per row and an editable rate, and a changed rate shows on the card.
test('REQ-609 the Review header shows the consultant cost breakdown and lets the person edit the hours and the rate', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const card = ui.page.locator('[data-consultant-saved]');
    await card.waitFor({ timeout: 20000 });
    assert.equal(await card.locator('[data-consultant-hours]').count(), 0, 'the breakdown starts closed');
    await card.locator('[data-consultant-open]').click();
    const hours = card.locator('[data-consultant-hours]');
    await hours.waitFor({ timeout: 5000 });
    for (const label of ['use cases written', 'mvps built', 'documents written']) {
      const input = hours.getByLabel(`Hours for each ${label}`);
      assert.equal(await input.count(), 1, `an editable hours input for ${label}`);
      assert.ok(await input.isEditable(), `${label} hours are editable`);
    }
    const rate = hours.getByLabel('Rate per hour');
    assert.ok(await rate.isEditable(), 'the rate is editable');
    await rate.fill('777');
    assert.match(await card.innerText(), /at \$?777 an hour/, 'the edited rate shows on the card');
  } finally { await ui.close(); }
});

const hueOf = (s) => {
  const [r, g, b] = rgb(s);
  if (r > g + 8 && r > b + 8) return 'red';
  if (g > r + 3 && g > b + 3) return 'green';
  if (b > r + 8 && b > g + 3) return 'blue';
  return `neither (${s})`;
};
const fillOf = (page, selector) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);

test('REQ-631: in the App the value box paints red, the discovery cost saved box green and the score box blue', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-run-header-value]').waitFor({ timeout: 20000 });
    await page.locator('[data-consultant-saved][data-metric="saved"]').first().waitFor({ timeout: 20000 });
    assert.equal(hueOf(await fillOf(page, '[data-consultant-saved][data-metric="saved"]')), 'green', 'discovery cost saved box is green');
    await toView(page, 'Overview');
    await page.locator('[data-value-total][data-metric="value"]').first().waitFor({ timeout: 20000 });
    assert.equal(hueOf(await fillOf(page, '[data-value-total][data-metric="value"]')), 'red', 'value total box is red');
  } finally { await ui.close(); }
  const ui2 = await openUi('choose', CHOOSE, '', { mount });
  try {
    await ui2.page.locator('[data-run="83"] [data-run-value-box][data-metric="value"]').waitFor({ timeout: 20000 });
    assert.equal(hueOf(await fillOf(ui2.page, '[data-run="83"] [data-run-value-box][data-metric="value"]')), 'red', 'run value box is red');
    await ui2.page.locator('[data-score-box][data-metric="score"]').first().waitFor({ timeout: 20000 });
    assert.equal(hueOf(await fillOf(ui2.page, '[data-score-box][data-metric="score"]')), 'blue', 'score box is blue');
  } finally { await ui2.close(); }
});
