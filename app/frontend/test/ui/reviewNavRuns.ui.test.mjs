// REQ-444 (FX-35): Review navigation, run list and selection. D10 view switch scrolls to top; D11 step chips never cut off;
// D14 Latest Run badge on the newest run; D15 list newest first with the Start count; D17 selection resets when the run changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const list = (page) => page.getByRole('region', { name: 'Use case list' });
const cards = (page) => list(page).locator('[data-use-case-row]');
const heading = (page) => page.locator('[data-run-heading]');
const poll = async (check, what, timeout = 10000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};

async function open(state = REVIEW_STATE, extra = {}) {
  const ui = await openUi('results', state, '', extra);
  await cards(ui.page).first().waitFor();
  return ui;
}

test('D10: a view switch from a scrolled Use cases view lands at the top of Business', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 500 });
    await page.evaluate(() => window.scrollTo(0, 400));
    await poll(async () => (await page.evaluate(() => window.scrollY)) > 100, 'the Use cases view scrolled down');
    await toView(page, 'Overview');
    await page.locator('[data-executive-summary]').waitFor();
    await poll(async () => (await page.evaluate(() => window.scrollY)) <= 10, 'scrollY is at most 10 after the switch');
    assert.ok((await page.evaluate(() => window.scrollY)) <= 10);
    // Back keeps working: the view before returns.
    await page.goBack();
    await cards(page).first().waitFor();
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D11: on Assets the last step chip of "Run finished" is fully visible (or a scroll hint exists) at 1280 and 390, left to right and right to left', async () => {
  for (const width of [1280, 390]) {
    for (const dir of ['ltr', 'rtl']) {
      const ui = await open();
      const { page } = ui;
      try {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
        await toView(page, 'Overview');
        const last = page.locator('[data-testid="execution-complete"]').locator('xpath=ancestor::div[contains(@class,"shadow-elevated")]').getByText('Executive Readout', { exact: true });
        await last.waitFor();
        const label = `${width}px ${dir}`;
        const seen = await last.evaluate((el) => {
          const row = el.closest('.border-t');
          const box = el.getBoundingClientRect();
          const cut = row.getBoundingClientRect();
          return {
            inside: box.left >= Math.max(0, cut.left) - 1 && box.right <= Math.min(window.innerWidth, cut.right) + 1,
            hint: Boolean(row.parentElement.querySelector('[data-scroll-hint]')) || row.scrollWidth <= row.clientWidth + 1,
          };
        });
        assert.ok(seen.inside || seen.hint, `${label}: the last chip is cut off with no hint`);
        assert.deepEqual(ui.pageErrors, [], label);
      } finally {
        await ui.close();
      }
    }
  }
});

const full = (sid, business, finished, [runs, rank], extra = {}) => ({
  session_id: sid, completed_percent: 100, business_name: business, widget_values: { business }, create_at: finished,
  last_updated: finished, completed_on: finished, business_runs: runs, business_rank: rank, ...extra,
});
// The order the server lists them (by creation), mixed on purpose; the newest finished run is W11, not W1.
const MIXED = [
  full('42', 'W1 Bakehouse Walk', '2026-11-19T17:09:00Z', [3, 3]),
  full('102', 'W1 Bakehouse Walk', '2026-11-19T09:44:00Z', [3, 3]),
  full('103', 'W1 Bakehouse Walk', '2026-11-21T03:00:00Z', [3, 1]),
  full('104', 'W11 rc2g Walk', '2026-11-21T14:31:00Z', [1, 1]),
  full('105', 'W10 Walk', '2026-11-21T03:25:00Z', [1, 1]),
  full('106', 'W5 Walk', '2026-11-19T09:35:00Z', [1, 1]),
];
const asRuns = async (page) => {
  await heading(page).getByRole('button', { name: 'Change run' }).click();
  const runs = page.getByRole('group', { name: 'Runs' });
  await runs.locator('[data-run="104"]').waitFor();
  return runs;
};

const asRunsAny = async (page) => {
  await heading(page).getByRole('button', { name: 'Change run' }).click();
  const runs = page.getByRole('group', { name: 'Runs' });
  await runs.locator('[data-run]').first().waitFor();
  return runs;
};

test('D14 and D15: Change run lists the runs newest first and the Latest Run badge sits on the newest run', async () => {
  const ui = await open({ ...REVIEW_STATE, sessions: MIXED });
  const { page } = ui;
  try {
    const runs = await asRuns(page);
    const order = await runs.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));
    assert.deepEqual(order, ['104', '105', '103', '42', '102', '106'], 'newest finished first');
    const badged = await runs.locator('[data-run]').evaluateAll((els) => els.filter((el) => el.querySelector('[data-latest-run]')).map((el) => el.getAttribute('data-run')));
    assert.deepEqual(badged, ['104'], 'the badge is on the newest run only');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D15: the Change run header count is the Start count for the same runs, past the first 20', async () => {
  const many = Array.from({ length: 25 }, (_v, i) => full(String(i === 0 ? 42 : 200 + i), `Biz ${i}`, `2026-11-${String(1 + i).padStart(2, '0')}T10:00:00Z`, [1, 1]));
  const mount = (app) => app.get('/api/inspire/sessions', (req, res) => res.json({ sessions: req.query.all === '1' ? many : many.slice(0, 20), truncated: false }));
  const state = { ...REVIEW_STATE, sessions: many };
  const start = await openUi('choose', state, '', { mount });
  let startCount;
  try {
    await start.page.getByText(`${many.length} completed`).first().waitFor(); // K16-02: Start first shows the small request's 20, then the full list
    startCount = Number(/(\d+) completed/.exec(await start.page.locator('body').innerText())[1]);
  } finally {
    await start.close();
  }
  assert.equal(startCount, 25);
  const ui = await open(state, { mount });
  const { page } = ui;
  try {
    await heading(page).getByRole('button', { name: 'Change run' }).click();
    const runs = page.getByRole('group', { name: 'Runs' });
    await runs.getByRole('heading').waitFor();
    const shown = Number(/\((\d+)\)/.exec(await runs.getByRole('heading').innerText())[1]);
    assert.equal(shown, startCount, 'the header counts the same runs Start counts');
    assert.equal(await runs.locator('[data-run]').count(), startCount);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D17: select 3 cards in one run, switch to another run: nothing is selected and no bulk action is offered', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    for (const n of ['Predict churn', 'Score upsell', 'Segment shoppers']) await page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check();
    await page.getByRole('toolbar', { name: 'Actions for the selected use cases' }).waitFor();
    await heading(page).getByRole('button', { name: 'Change run' }).click();
    const runs = page.getByRole('group', { name: 'Runs' });
    await runs.locator('[data-run="41"]').click();
    await heading(page).getByText(/Completed Oct 29/).waitFor();
    await cards(page).first().waitFor();
    assert.equal(await page.locator('input[type="checkbox"]:checked').count(), 0, 'no card is ticked');
    assert.equal(await page.getByRole('toolbar', { name: 'Actions for the selected use cases' }).count(), 0, 'no bulk action is offered');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-589 RC0-1-05: the badge goes where the card's own date says newest, not where a later answers save moved last_updated.
test('RC0-1-05: Start puts Latest Run on the business\'s newest run by the dates it shows', async () => {
  const sessions = [
    full('301', 'Gamma Co', '2026-11-25T10:00:00Z', [2, 1], { last_updated: '2026-11-28T10:00:00Z' }),
    full('302', 'Gamma Co', '2026-11-27T10:00:00Z', [2, 2], { last_updated: '2026-11-27T10:00:00Z' }),
  ];
  const ui = await openUi('choose', { ...REVIEW_STATE, sessions });
  try {
    await ui.page.locator('[data-run="301"]').waitFor();
    const badged = await ui.page.locator('[data-run]').evaluateAll((els) => els.filter((el) => el.querySelector('[data-latest-run]')).map((el) => el.getAttribute('data-run')));
    assert.deepEqual(badged, ['302']);
  } finally {
    await ui.close();
  }
});

// RC3-W1b-02 (T-SET-06): the Change run heading counts every listed run, its status breakdown is the Home chip's, and the "newest 20 of N" note shows only when the totals are cut.
test('RC3-W1b-02: Change run counts all listed runs with the Home status breakdown; the newest-20 note names N and shows only past 20', async () => {
  const mix = (n) => Array.from({ length: n }, (_v, i) => full(String(i === 0 ? 42 : 300 + i), `Biz ${i}`, `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T10:00:00Z`, [1, 1],
    i % 5 === 4 ? { processing_status: 'failed' } : i % 7 === 6 ? { completed_percent: 40, completed_on: null } : {}));
  for (const [n, cut] of [[25, true], [12, false]]) {
    const many = mix(n);
    const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id
      ? { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }
      : { runs: [], all: { totals: [{ currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }], n_calculated: 1, n_estimated: 0 }, truncated: cut, cap: 20 }));
    const state = { ...REVIEW_STATE, sessions: many };
    const start = await openUi('choose', state, '', { mount });
    let chip;
    try {
      await start.page.getByText(`${many.filter((s) => s.processing_status !== 'failed' && s.completed_on).length} completed`).first().waitFor(); // K16-02: Start first shows the small request's 20, then the full list
      chip = /(\d+ completed[^\n]*)/.exec(await start.page.locator('body').innerText())[1].trim();
    } finally { await start.close(); }
    const ui = await open(state, { mount });
    try {
      const runs = await asRunsAny(ui.page);
      assert.equal((await runs.getByRole('heading').innerText()).replace(/\s+/g, ' ').trim(), `RUNS (${n})`);
      assert.equal(await runs.locator('[data-run]').count(), n);
      assert.equal((await runs.locator('[data-run-counts-line]').innerText()).trim(), chip, 'the breakdown is the Home chip');
      const note = ui.page.locator('[data-value-all-panel]').getByText(/The total counts only/);
      if (cut) assert.equal((await note.innerText()).trim(), `The total counts only the newest 20 of ${n} runs`);
      else assert.equal(await note.count(), 0);
    } finally { await ui.close(); }
  }
});

// RC3-W1b-04 (T-SET-03): Start lists the previous runs newest first by the date each card shows, and the badge names its business.
test('RC3-W1b-04: Start lists runs newest first by the shown date and badges "Latest for <business>"', async () => {
  const sessions = [
    full('401', 'Alpha Co', '2026-11-25T10:00:00Z', [2, 2], { last_updated: '2026-11-29T10:00:00Z' }),
    full('402', 'Beta Co', '2026-11-26T10:00:00Z', [1, 1]),
    full('403', 'Alpha Co', '2026-11-27T10:00:00Z', [2, 1]),
    full('404', 'Gamma Co', '2026-11-24T10:00:00Z', [1, 1]),
  ];
  const ui = await openUi('choose', { ...REVIEW_STATE, sessions });
  try {
    await ui.page.locator('[data-run="401"]').waitFor();
    const order = await ui.page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));
    assert.deepEqual(order, ['403', '402', '401', '404']);
    const badges = await ui.page.locator('[data-latest-run]').evaluateAll((els) => els.map((el) => `${el.closest('[data-run]').getAttribute('data-run')}:${el.textContent.trim()}`));
    assert.deepEqual(badges, ['403:Latest for Alpha Co']);
    // RC11K-K16-02: the badge is inline-flex, which drops the space before <bdi>; the person reads what innerText renders, not textContent.
    const shown = await ui.page.locator('[data-latest-run]').evaluateAll((els) => els.map((el) => el.innerText.trim()));
    assert.deepEqual(shown, ['Latest for Alpha Co']);
  } finally { await ui.close(); }
});

// RC11K-K16-02: Start must not wait for the full list. The page asks first for the newest runs (no all=1); the full list (up to 1000 runs, 180 KB,
// a visibility probe per scope) arrives later and fills in the band and the filters. Held here for 60 s, the cards still show within 5 s.
test('RC11K-K16-02: Start shows run cards from a first small request while the all=1 list is still loading', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const asked = [];
  const mount = (app) => app.get('/api/inspire/sessions', async (req, res) => {
    asked.push(req.query.all === '1' ? 'all' : 'first');
    if (req.query.all === '1') await Promise.race([gate, new Promise((r) => setTimeout(r, 60000))]);
    res.json({ sessions: MIXED, truncated: req.query.all !== '1' });
  });
  const ui = await openUi('choose', REVIEW_STATE, '', { mount });
  try {
    await ui.page.locator('[data-run="104"]').waitFor({ timeout: 5000 });
    assert.equal(await ui.page.getByText('Loading your runs').count(), 0);
    assert.equal(asked[0], 'first', 'the first sessions request is the small one');
  } finally { release(); await ui.close(); }
});

// RC3-W1b-03 (T-G-03/T-G-04): the loading skeleton has the loaded page's width cap at 1920 and 2560, and says "Loading your runs" at once (T-G-04).
test('RC3-W1b-03: the Start skeleton keeps the page width cap and shows "Loading your runs" at once', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const mount = (app) => app.get('/api/inspire/sessions', async (_req, res) => { await gate; res.json({ sessions: MIXED, truncated: false }); });
  const ui = await openUi('choose', REVIEW_STATE, '', { mount });
  const { page } = ui;
  try {
    const box = page.locator('.skeleton').first();
    await box.waitFor();
    assert.equal(await page.getByText('Loading your runs').count(), 1, 'the loading text shows at once (T-G-04: a spinner within 100 ms beside each wait text)');
    const widths = {};
    for (const w of [1920, 2560]) {
      await page.setViewportSize({ width: w, height: 1200 });
      widths[w] = await page.locator('[data-runs-loading]').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    }
    assert.deepEqual(widths, { 1920: 1440, 2560: 1440 }, 'the skeleton column is the loaded 1440 px column');
    await page.getByText('Loading your runs').waitFor({ timeout: 6000 });
    release();
    await page.locator('[data-run="104"]').waitFor();
    assert.equal(await page.getByText('Loading your runs').count(), 0);
  } finally { release(); await ui.close(); }
});
