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

test('1: a row with a 2-line statement is 140-192px tall at 1440', async () => {
  const { ui, row } = await openReview();
  try {
    const b = await row('N01-U03').boundingBox();
    assert.ok(b.height >= 140 && b.height <= 192, `row height ${b.height}px in 140-192`);
    const clamp = await row('N01-U03').locator('[data-row-statement]').evaluate((e) => ({ lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) }));
    assert.equal(clamp.lines, 2, 'the statement clamps to 2 lines');
  } finally { await ui.close(); }
});

test('REQ-516-note 2: the score box is blue, the value box is red with ink text >= 4.5:1 in light and dark (value#9)', async () => {
  const { ui, page, row } = await openReview();
  try {
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const score = await paints(row('N01-U01').locator('[data-score-box]'));
      const value = await paints(row('N01-U01').locator('[data-value-box]'));
      assert.notEqual(score.bg, score.primary, `score box is not the primary colour (dark=${dark})`);
      // REQ-631 (supersedes REQ-608 value#9): the value box is red and the amount is ink.
      assert.ok(rgb(value.bg)[0] > rgb(value.bg)[1] + 60, `value box is red (dark=${dark})`);
      const c = contrast(rgb(value.text), flat(value.bg, value.surface));
      assert.ok(c >= 4.5, `ink on the value box ${c.toFixed(2)}:1 >= 4.5 (dark=${dark})`);
    }
  } finally { await ui.close(); }
});

test('3: badges, chips, domain line, Build MVP and Generate docs are inside the row', async () => {
  const { ui, row } = await openReview();
  try {
    const r = row('N01-U01');
    const rb = await r.boundingBox();
    for (const [label, loc] of [['Best of Best badge', r.getByText(/Best of Best/)], ['chips', r.locator('[data-kind-chip]')], ['quality bar', r.locator('[data-testid="quality-bar-chip"]')],
      ['domain line', r.locator('[data-row-domain]')], ['Build MVP', r.getByRole('button', { name: /MVP$/ })], ['row More menu (Generate docs and the asset links, REQ-510 L5)', r.getByRole('button', { name: /^More$/ })]]) {
      const b = await loc.first().boundingBox();
      assert.ok(b, `${label} is visible`);
      assert.ok(b.x >= rb.x && b.x + b.width <= rb.x + rb.width + 1 && b.y >= rb.y && b.y + b.height <= rb.y + rb.height + 1, `${label} is inside the row`);
    }
    assert.match((await r.locator('[data-row-domain]').innerText()).replace(/\s+/g, ' '), /Customer/);
  } finally { await ui.close(); }
});

test('4: "How we got this number" and the four build flags are in the reader, not in the row', async () => {
  const { ui, page, row } = await openReview();
  try {
    assert.equal(await row('N01-U01').getByText(/How we got this number/).count(), 0, 'not in the row');
    assert.equal(await row('N01-U01').locator('[data-use-case-assets]').count(), 0, 'no flags in the row');
    const reader = await openReader(page, row('N01-U01'));
    await reader.getByText(/How we got this number/).first().waitFor({ timeout: 10000 });
    const assets = reader.locator('[data-use-case-assets]').first();
    await assets.waitFor({ timeout: 10000 });
    assert.match((await assets.innerText()).replace(/\s+/g, ' '), /App: Yes.*Dashboard: No.*Lakebase: Yes.*Genie Agent: No/);
  } finally { await ui.close(); }
});

test('5: no sideways scroll at 390 and 1280', async () => {
  for (const w of [1280, 390]) {
    const { ui, page, list } = await openReview(w, 900);
    try {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `page scrolls sideways by ${over}px at ${w}`);
      const region = await list.evaluate((e) => e.scrollWidth - e.clientWidth);
      assert.ok(region <= 0, `list scrolls sideways by ${region}px at ${w}`);
    } finally { await ui.close(); }
  }
});

test('6: a long title wraps without an ellipsis, and an Arabic name is dir=auto', async () => {
  const { ui, row } = await openReview();
  try {
    const long = row('N01-U01').locator('[data-row-name]');
    const m = await long.evaluate((e) => ({ over: getComputedStyle(e).textOverflow, ws: getComputedStyle(e).whiteSpace, h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) }));
    assert.notEqual(m.over, 'ellipsis');
    assert.notEqual(m.ws, 'nowrap');
    assert.ok(m.h >= m.lh * 1.5, `the long title wraps onto 2+ lines (${m.h}px)`);
    assert.equal(await row('N01-U02').locator('[data-row-name]').getAttribute('dir'), 'auto');
    assert.equal((await row('N01-U02').locator('[data-row-name]').innerText()).trim(), ARABIC);
  } finally { await ui.close(); }
});

// REQ-593 B1, B2 (Amr 29 Nov): the use case value box is solid brand red with white text, with a value and before it is computed; Build MVP is a red primary button.
const red = ([r, g, b]) => r > g + 60 && r > b + 60;
test('REQ-593 B1 (REQ-631): the value box is red with ink text >= 4.5:1, with a value and not yet computed, in light and dark', async () => {
  const { ui, page, row } = await openReview();
  try {
    for (const dark of [false, true]) {
      await setDark(page, dark);
      for (const [no, state] of [['N01-U01', 'calculated'], ['N01-U02', 'none']]) {
        const box = row(no).locator('[data-value-box]');
        await box.waitFor({ timeout: 10000 });
        assert.equal(await box.getAttribute('data-value-box-state'), state);
        const got = await box.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, surface: getComputedStyle(document.body).backgroundColor, style: getComputedStyle(e).borderTopStyle,
          ink: [...e.querySelectorAll('span')].filter((s) => s.textContent.trim() && !s.hasAttribute('data-value-tag')).map((s) => getComputedStyle(s).color) }));
        // REQ-631: a value shows red; the empty Calculate tile stays an outlined neutral button (c22Ui6 runs#28).
        assert.equal(red(rgb(got.bg)), state === 'calculated', `${no} fill (REQ-631), got ${got.bg} (dark=${dark})`);
        assert.equal(got.style, 'solid', `${no} border is solid`);
        for (const ink of got.ink) {
          assert.ok(contrast(rgb(ink), flat(got.bg, got.surface)) >= 4.5, `${no} ink on the red tile >= 4.5:1 (dark=${dark})`);
        }
      }
    }
  } finally { await ui.close(); }
});

test('REQ-593 B2: Build MVP is a red primary button in the row and in the bulk bar', async () => {
  const { ui, page, row } = await openReview();
  try {
    // REQ-608 results#1: only the first row's Build MVP is the filled red primary; the others are outlined.
    const btn = page.locator('[data-use-case-row]').first().getByRole('button', { name: /^(Build|Open) MVP$/ });
    const bg = await btn.evaluate((e) => getComputedStyle(e).backgroundColor);
    assert.ok(red(rgb(bg)), `Build MVP is red, got ${bg}`);
    assert.deepEqual(rgb(await btn.evaluate((e) => getComputedStyle(e).color)), [255, 255, 255]);
    await row('N01-U02').getByRole('checkbox').first().check();
    const bulk = page.getByRole('button', { name: /^Build MVP for 1$/ });
    const bulkBg = await bulk.evaluate((e) => getComputedStyle(e).backgroundColor);
    assert.ok(red(rgb(bulkBg)), `Build MVP for 1 is red, got ${bulkBg}`);
  } finally { await ui.close(); }
});

// RC1-W3-01 (rc.1 walk): at 1280x800 the name column collapsed to 76px and the name broke one or two letters per line, with the quality pill cut off.
test('RC1-W3-01: at 1280x800 the name column is >= 200px, the name breaks at word boundaries only and the quality pill is whole', async () => {
  const { ui, row } = await openReview(1280, 800);
  try {
    const r = row('N01-U02');
    const name = await r.locator('[data-row-name]').evaluate((e) => {
      const w = e.getBoundingClientRect().width;
      const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit'; e.appendChild(probe);
      const widest = Math.max(...e.textContent.split(/\s+/).map((word) => { probe.textContent = word; return probe.getBoundingClientRect().width; }));
      probe.remove();
      return { w, widest, wrap: getComputedStyle(e).overflowWrap, wb: getComputedStyle(e).wordBreak };
    });
    assert.ok(name.w >= 200, `the name column is ${name.w}px at 1280`);
    assert.ok(name.widest <= name.w, `a word (${name.widest}px) fits the name column (${name.w}px)`);
    const chip = r.locator('[data-testid="quality-bar-chip"]').first();
    await chip.waitFor({ timeout: 10000 });
    const cut = await chip.evaluate((e) => e.scrollWidth - e.clientWidth);
    assert.ok(cut <= 0, `the quality pill is cut off by ${cut}px`);
  } finally { await ui.close(); }
});

// RC1-W3-02 (rc.1 walk): the status pill on the red value box had a 10% tint, so it showed dark text on red. Every pill is >= 4.5:1 against what it sits on.
test('RC1-W3-02: the pill on the red value box has a solid fill and text >= 4.5:1 against it, in light and dark', async () => {
  const { ui, page, row } = await openReview();
  try {
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const tag = row('N01-U01').locator('[data-value-box] [data-value-tag]');
      await tag.waitFor({ timeout: 10000 });
      const got = await tag.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, ink: getComputedStyle(e).color }));
      const a = Number((got.bg.match(/[\d.]+/g) || [])[3] ?? 1);
      assert.equal(a, 1, `the pill fill is solid, got ${got.bg} (dark=${dark})`);
      assert.ok(contrast(rgb(got.ink), rgb(got.bg)) >= 4.5, `pill text ${got.ink} on ${got.bg} >= 4.5:1 (dark=${dark})`);
    }
  } finally { await ui.close(); }
});

// RC1-W6-04: the longest verb ("INCREASE REVENUE") was cut off by the 120px row value box.
test('RC1-W6-04: the value box verb "INCREASE REVENUE" fits inside the row box', async () => {
  const { ui, row } = await openReview(1280, 800);
  try {
    const got = await row('N01-U01').locator('[data-value-box]').evaluate((box) => {
      const verb = box.querySelector('[data-value-verb]');
      verb.textContent = 'INCREASE REVENUE';
      const b = box.getBoundingClientRect(); const v = verb.getBoundingClientRect();
      return { left: v.left - b.left, right: b.right - v.right, over: verb.scrollWidth - verb.clientWidth, boxOver: box.scrollHeight - box.clientHeight };
    });
    assert.ok(got.left >= 0 && got.right >= 0, `the verb sticks out of the box (${got.left}px left, ${got.right}px right)`);
    assert.ok(got.boxOver <= 0, `the box content overflows by ${got.boxOver}px`);
  } finally { await ui.close(); }
});

test('RC11KF-K15-05: the verb label keeps >= 4px inside the value cell at 1440 and 1280, and no row cell is a lone "-"', async () => {
  for (const [w, h] of [[1440, 900], [1280, 800]]) {
    const { ui, row, list } = await openReview(w, h);
    try {
      const got = await row('N01-U01').locator('[data-value-box]').evaluate((box) => {
        const verb = box.querySelector('[data-value-verb]');
        verb.textContent = 'INCREASE REVENUE';
        const b = box.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(verb); const v = r.getBoundingClientRect();
        const bw = parseFloat(getComputedStyle(box).borderLeftWidth);
        return { left: v.left - b.left - bw, right: b.right - v.right - bw, boxOver: box.scrollHeight - box.clientHeight };
      });
      assert.ok(got.left >= 4 && got.right >= 4, `${w}: the verb gap is ${got.left}px left, ${got.right}px right`);
      assert.ok(got.boxOver <= 0, `${w}: the box content overflows by ${got.boxOver}px`);
      const lone = await list.locator('[data-use-case-row] *').evaluateAll((els) => els.filter((e) => !e.children.length && e.textContent.trim() === '-').length);
      assert.equal(lone, 0, `${w}: a row cell shows a lone "-"`);
    } finally { await ui.close(); }
  }
});

// REQ-516 + REQ-485 (T-RES-10, D-C107-5): the below-bar reason stays in the row (decided c32ResBoxes regex) but is one clamped line, so the card keeps its compact height.
test('REQ-516 f516keep: the below-bar reason is a single clamped line and the row stays 140-192px at 1440', async () => {
  const REASON = 'Scored below your quality bar because the data it needs is only partly available and the expected value is still an estimate, so the team should confirm the inputs before building it';
  const below = { ...edited, domains: edited.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => (u.No === 'N01-U03' ? { ...u, meets_quality_bar: 'N', below_bar_reason: REASON } : u)) })) };
  const ui = await openUi('results', { ...REVIEW_STATE, results: below }, '', { mount });
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    const row = ui.page.locator('[data-use-case-row][data-use-case-no="N01-U03"]');
    await row.waitFor({ timeout: 15000 });
    const got = await row.locator('[data-testid="quality-bar-reason"]').evaluate((e) => {
      const cs = getComputedStyle(e);
      return { clamp: cs.webkitLineClamp, lines: Math.round(e.getBoundingClientRect().height / parseFloat(cs.lineHeight)), size: parseFloat(cs.fontSize), mt: parseFloat(cs.marginTop) };
    });
    assert.equal(got.clamp, '1', 'the reason clamps to 1 line');
    assert.equal(got.lines, 1, 'the reason takes one line');
    assert.ok(got.size <= 12 && got.mt === 0, `the reason is small (${got.size}px) with no extra margin (${got.mt}px)`);
    const b = await row.boundingBox();
    assert.ok(b.height >= 140 && b.height <= 192, `below-bar row height ${b.height}px in 140-192`);
  } finally { await ui.close(); }
});
