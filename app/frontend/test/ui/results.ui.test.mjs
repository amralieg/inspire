import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { FAKE_CLOCK, closeBrowser, lowContrast, lowContrastThroughAnimations, openUi, setDark, settled, toView, until, watchAsks } from './uiSupport.mjs';
import { RESULTS } from './implementFixtures.js';
import { closeReader, openReader, panelSettled, readerOf } from './reviewRows.mjs';

const { SLOW_WAREHOUSE_MESSAGE } = createRequire(import.meta.url)('../../../backend/lib/sqlStatements.js');

test.after(closeBrowser);

const STATE = { results: RESULTS, useCases: [] };

const list = (page) => page.getByRole('region', { name: 'Use case list' });
const cards = (page) => list(page).locator('[data-use-case-row]');
const card = (page, name) => cards(page).filter({ hasText: name });
const panel = (page, title) => page.getByRole('button', { name: new RegExp(`^${title}\\b`) }).first();

async function ready(page) {
  await list(page).waitFor();
  await cards(page).first().waitFor();
}

test('the search finds a use case by the business title its card shows under the name, and only that one', async () => {
  const titled = {
    ...RESULTS,
    domains: RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => (u.No === 'N02-U02'
      ? { ...u, description: u.Name, usecase: 'Warn buyers 2 days before a supplier delivery slips', short_name: 'Warn buyers 2 days before a supplier delivery slips' }
      : u)) })),
  };
  const ui = await openUi('results', { ...STATE, results: titled });
  const { page } = ui;
  try {
    await ready(page);
    await card(page, 'Spot late suppliers').getByText('Warn buyers 2 days before a supplier delivery slips').waitFor();
    await page.getByPlaceholder('Search use cases...').fill('Warn buyers 2 days before a supplier delivery slips');
    assert.equal(await cards(page).count(), 1);
    assert.match(await cards(page).first().innerText(), /Spot late suppliers/);
    await page.getByPlaceholder('Search use cases...').fill('supplier delivery slips churn');
    await page.getByText('No use cases match your filters.').waitFor();
    assert.equal(await cards(page).count(), 0, 'a phrase no card carries finds nothing');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the Results page is the list it was before the grid: the sidebar and the filter bar narrow the cards, best of best comes first, and Clear brings every card back', async () => {
  const ui = await openUi('results', STATE);
  const { page } = ui;
  try {
    await ready(page);
    assert.equal(await page.locator('[data-use-case-grid], [data-use-case-catalog]').count(), 0, 'no grid or facet rail');
    assert.equal(await cards(page).count(), 6);
    assert.match(await cards(page).first().innerText(), /Predict churn/, 'best of best rank 1 leads');
    assert.match(await cards(page).nth(1).innerText(), /Forecast stock/, 'best of best rank 2 follows');
    if ((await panel(page, 'Domains').getAttribute('aria-expanded')) === 'false') await panel(page, 'Domains').click();
    await page.getByRole('button', { name: /^Supply\b/ }).click();
    assert.equal(await cards(page).count(), 2);
    assert.match(await page.getByText(/use cases$/).filter({ hasText: ' of ' }).first().innerText(), /2\s+of\s+6 use cases/);
    await page.getByPlaceholder('Search use cases...').fill('late');
    assert.equal(await cards(page).count(), 1);
    assert.match(await cards(page).first().innerText(), /Spot late suppliers/);
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    assert.equal(await cards(page).count(), 6);
    // sync results#6 254f55cd0: Sponsors starts open, so its choice is already visible as a radio chip
    await page.getByRole('radio', { name: /^Head of Sales\b/ }).click();
    assert.equal(await cards(page).count(), 1);
    assert.match(await cards(page).first().innerText(), /Score upsell/);
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    const churn = card(page, 'Predict churn');
    await openReader(page, churn);
    assert.notEqual(await churn.getAttribute('data-open'), null, 'the clicked row is the open one');
    await readerOf(page).getByText('Build predict churn').first().waitFor();
    await card(page, 'Forecast stock').locator('[data-row-name]').click();
    await readerOf(page).getByText('Forecast stock').first().waitFor();
    assert.equal(await churn.getAttribute('data-open'), null, 'one card is open at a time');
    assert.equal(await readerOf(page).count(), 1, 'one reader is open at a time');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('an open card says what the Deep data check found, and a card without the check says nothing about it', async () => {
  const ui = await openUi('results', STATE);
  const { page } = ui;
  try {
    await ready(page);
    const line = readerOf(page).locator('[data-testid="data-signal"]');
    await openReader(page, card(page, 'Predict churn'));
    await line.waitFor();
    assert.equal(await line.innerText(), 'The data shows no signal: no signal column separates the outcome. Inspire kept it because the instructions ask for it.');
    await card(page, 'Score upsell').locator('[data-row-name]').click();
    await readerOf(page).getByText('Data check passed').waitFor();
    assert.equal(await line.innerText(), 'Data check passed: basket_size moves with the outcome, with a correlation of 0.210.');
    await card(page, 'Segment shoppers').locator('[data-row-name]').click();
    await readerOf(page).getByText('Build segment shoppers').first().waitFor();
    assert.equal(await line.count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the contrast check measures gradient fills by their weakest stop and skips decoration and disabled controls', async () => {
  const ui = await openUi('header');
  const { page } = ui;
  try {
    await page.setContent(`<body style="margin:0;background:#ffffff">
      <button style="background-image:linear-gradient(to right,#D92E1B,#CC2A19);color:#fff">Solid gradient</button>
      <button style="background-image:linear-gradient(to right,#FF3621,#FF4A36);color:#fff">Bright on light</button>
      <div style="background:#09090B"><button style="background:transparent;background-image:linear-gradient(to right,#D92E1B,#FF4A36);color:#fff">Bright stop on dark</button></div>
      <p style="background-image:linear-gradient(to right,rgba(255,54,33,0.06),transparent);color:#18181B">Faint tint</p>
      <p style="background-image:linear-gradient(to right,rgba(255,54,33,0.06),transparent);color:#ffffff">White on faint tint</p>
      <span aria-hidden="true" style="color:#eeeeee">Decoration</span>
      <button disabled style="color:#eeeeee">Locked</button>
    </body>`);
    const result = await lowContrast(page, ['body']);
    assert.equal(result.checked, 5);
    assert.deepEqual(result.low.map((l) => l.replace(/: [\d.]+$/, '')), ['Bright on light', 'Bright stop on dark', 'White on faint tint']);
  } finally {
    await ui.close();
  }
});

test('the contrast check measures the colors a theme switch settles on, not the fade in between', async () => {
  const ui = await openUi('header');
  const { page } = ui;
  try {
    await page.setContent(`<style>
      body { margin:0; background:#ffffff; color:#18181B; transition: background-color 10s ease, color 10s ease; }
      .panel { background:#ffffff; }
      .dim { color:#18181B; }
      html.dark body { background:#09090B; color:#F0F0F3; }
      html.dark .panel { background:#111113; }
      html.dark .dim { color:#1A1A1F; }
    </style><div class="panel"><p>Inherited text</p><p class="dim">Dark text on the dark panel</p></div>`);
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    const result = await lowContrast(page, ['body']);
    assert.equal(result.checked, 2);
    assert.deepEqual(result.low.map((l) => l.replace(/: [\d.]+$/, '')), ['Dark text on the dark panel']);
  } finally {
    await ui.close();
  }
});

test('the landing page reads at 4.5:1 or better in light and in dark at every point of its animations', async () => {
  const ui = await openUi('landing');
  const { page } = ui;
  try {
    await page.getByText('Scroll to explore').waitFor();
    await page.waitForFunction(() => document.getAnimations().filter((a) => a instanceof CSSAnimation).length >= 3, null, { timeout: 15000 });
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const mode = dark ? 'dark' : 'light';
      const result = await lowContrastThroughAnimations(page, ['body']);
      assert.ok(result.checked >= 15, `${mode}: measured ${result.checked} text elements`);
      assert.ok(result.animations >= 3, `${mode}: paused ${result.animations} animations`);
      assert.deepEqual(result.low, [], `${mode} landing`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the header reads at 4.5:1 or better in light and in dark on its current, open and locked steps', async () => {
  const ui = await openUi('header');
  const { page } = ui;
  try {
    const nav = page.locator('header nav');
    await nav.waitFor();
    assert.equal(await nav.getByRole('button', { name: /Build/ }).isDisabled(), true, 'a locked step');
    assert.equal(await nav.getByRole('button', { name: /^01\s*Start$/ }).isEnabled(), true, 'an open step');
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const mode = dark ? 'dark' : 'light';
      const result = await lowContrast(page, ['header']);
      assert.ok(result.checked >= 8, `${mode}: measured ${result.checked} header elements`);
      assert.deepEqual(result.low, [], `${mode} header`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the whole Results page, its open sidebar panels and every kind of open card read at 4.5:1 or better in light and in dark', async () => {
  const ui = await openUi('results', STATE);
  const { page } = ui;
  try {
    await ready(page);
    for (const title of ['Domains', 'Strategy', 'Beneficiaries', 'Sponsors']) {
      if (title === 'Domains' && (await panel(page, title).getAttribute('aria-expanded')) !== 'false') continue;
      if (await panel(page, title).count()) await panel(page, title).click();
    }
    await page.getByRole('button', { name: /^Customer\b/ }).click();
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const mode = dark ? 'dark' : 'light';
      await panelSettled(page);
      const plain = await lowContrast(page, ['body']);
      assert.ok(plain.checked >= 80, `${mode}: measured ${plain.checked} text elements`);
      assert.deepEqual(plain.low, [], `${mode} Results page with a domain filter on`);
      for (const name of ['Predict churn', 'Score upsell', 'Price elasticity']) {
        await openReader(page, card(page, name));
        await settled(page, '[data-review-reader]');
        const withCard = await lowContrast(page, ['[aria-label="Use case list"]', '[data-review-reader]']);
        assert.ok(withCard.checked >= 20, `${mode} ${name}: measured ${withCard.checked} card elements`);
        assert.deepEqual(withCard.low, [], `${mode} open card ${name}`);
        await closeReader(page);
      }
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the MVP tiles count the use cases by their MVP, a tile or the MVP filter narrows the cards, and clearing brings every card back', async () => {
  const now = new Date().toISOString();
  const row = (id, status) => ({ session_id: '42', use_case_id: id, spec_version: 1, status, created_by: 'amr@x', updated_at: now, spec_json: '{}' });
  const history = [row('N01-U01', 'ready'), row('N01-U02', 'ready_with_warnings'), row('N02-U01', 'filling'), row('N02-U02', 'failed'), row('N01-U04', 'uninstalled')];
  const ui = await openUi('results', { ...STATE, history });
  const { page } = ui;
  const names = async () => (await cards(page).allInnerTexts()).map((text) => ['Predict churn', 'Score upsell', 'Segment shoppers', 'Price elasticity', 'Forecast stock', 'Spot late suppliers']
    .find((name) => text.includes(name))).sort();
  try {
    await ready(page);
    await toView(page, 'Overview');
    const tiles = page.getByRole('group', { name: 'MVPs' });
    await tiles.getByRole('button', { name: 'MVPs started: 4' }).waitFor();
    for (const name of ['MVPs live: 2', 'Building: 1', 'Failed: 1', 'No MVP yet: 2']) {
      assert.equal(await tiles.getByRole('button', { name, exact: true }).count(), 1, name);
    }
    const live = tiles.getByRole('button', { name: 'MVPs live: 2' });
    await live.click();
    await card(page, 'Forecast stock').waitFor({ state: 'detached' });
    assert.deepEqual(await names(), ['Predict churn', 'Score upsell']);
    await toView(page, 'Overview');
    assert.equal(await live.getAttribute('aria-pressed'), 'true');
    for (const dark of [false, true]) {
      await setDark(page, dark);
      await panelSettled(page);
      const measured = await lowContrast(page, ['[aria-label="MVPs"]']);
      assert.ok(measured.checked >= 10, `${dark ? 'dark' : 'light'}: measured ${measured.checked} tile elements`);
      assert.deepEqual(measured.low, [], `${dark ? 'dark' : 'light'} MVP tiles with one picked`);
    }
    await live.click();
    await card(page, 'Forecast stock').waitFor();
    assert.equal(await cards(page).count(), 6, 'a second click on the picked tile shows every use case');
    await page.getByRole('button', { name: /^Advanced/ }).click(); // REQ-510 L5: the MVP filter sits behind More filters
    const filter = page.getByRole('combobox', { name: 'MVP', exact: true });
    await filter.selectOption('none');
    await card(page, 'Predict churn').waitFor({ state: 'detached' });
    assert.deepEqual(await names(), ['Price elasticity', 'Segment shoppers'], 'an uninstalled MVP counts as no MVP');
    await toView(page, 'Overview');
    assert.equal(await tiles.getByRole('button', { name: 'No MVP yet: 2' }).getAttribute('aria-pressed'), 'true', 'the dropdown and the tiles agree');
    await toView(page, 'Use cases');
    await page.getByRole('button', { name: 'Clear the MVP filter' }).click();
    await card(page, 'Predict churn').waitFor();
    assert.equal(await cards(page).count(), 6);
    await filter.selectOption('has');
    await card(page, 'Segment shoppers').waitFor({ state: 'detached' });
    assert.deepEqual(await names(), ['Forecast stock', 'Predict churn', 'Score upsell', 'Spot late suppliers']);
    await filter.selectOption('failed');
    await card(page, 'Predict churn').waitFor({ state: 'detached' });
    assert.deepEqual(await names(), ['Spot late suppliers']);
    await filter.selectOption('building');
    await card(page, 'Forecast stock').waitFor();
    assert.deepEqual(await names(), ['Forecast stock']);
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await card(page, 'Predict churn').waitFor();
    assert.equal(await cards(page).count(), 6);
    assert.equal(await filter.inputValue(), 'all', 'Clear resets the MVP filter too');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('RC6-G-02: a runs list that failed offline loads by itself when the network returns, with no click', async () => {
  let up = false;
  const mount = (app) => app.get('/api/inspire/sessions', (_req, res, next) => (up ? next() : res.status(502).json({ error: SLOW_WAREHOUSE_MESSAGE })));
  const ui = await openUi('results', STATE, '', { mount });
  const { page, made } = ui;
  try {
    await page.getByText('Could not load the runs').waitFor();
    await page.waitForTimeout(1500);
    assert.equal(await page.getByText('Could not load the runs').count(), 1, 'still down: the error stays');
    up = true;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.getByText('Could not load the runs').waitFor({ state: 'detached', timeout: 5000 });
    await ready(page);
    await page.getByRole('button', { name: 'Change run' }).click();
    await page.locator('button', { hasText: made.state.session.business_name }).first().waitFor();
  } finally {
    await ui.close();
  }
});

test('a warehouse too slow to answer shows its own message with Retry, and Retry brings the sessions back', async () => {
  const ui = await openUi('results', { ...STATE, sessionsErrors: [SLOW_WAREHOUSE_MESSAGE] });
  const { page, made } = ui;
  try {
    await page.getByText('Could not load the runs').waitFor(); // RC6-G-02: the list reloads itself after 5 s, so look at the error before anything slower
    assert.equal(await page.getByText(SLOW_WAREHOUSE_MESSAGE, { exact: false }).count(), 1, 'the page shows why and what to do');
    assert.equal(await page.getByText('Failed to fetch').count(), 0);
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    // D-C52-24: REQ-594m moved data-run + Complete to the wrapper
    const session = page.locator('[data-run]', { hasText: made.state.session.business_name }).filter({ hasText: 'Complete' });
    await session.first().waitFor();
    assert.equal(await page.getByText('Could not load the runs').count(), 0);
    await session.first().locator('button').first().click();
    await ready(page);
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 500/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('value tracking shows a KPI the agent did not measure as Not measured with its reason, and no baseline or change for it', async () => {
  const fixture = createRequire(import.meta.url)('../../../backend/test/fixtures/kpi_filter_parity.json');
  const mismatch = fixture.comparisons.find((c) => c.name === 'a stored negative-profit share filtered with = 0');
  const tracking = [
    { use_case_key: 'loss|c.s.web', title: 'Spot loss-making orders', kpi: mismatch.spec.name, baseline: { value: 0.0285, measured_on: '2026-10-24' }, current: null,
      change: 0.4, query: null, status: 'not_measured', reason: mismatch.problem },
    { use_case_key: 'churn|c.s.orders', title: 'Predict churn', kpi: 'Churn rate', baseline: { value: 12.5, measured_on: '2026-10-20' }, current: { value: 11.25 },
      change: -1.25, query: 'SELECT 1', status: 'measured' },
  ];
  const ui = await openUi('results', { ...STATE, results: { ...RESULTS, discovery_type: 'Deep', value_tracking: tracking } });
  const { page } = ui;
  try {
    await ready(page);
    await toView(page, 'Overview');
    const lost = page.locator('[data-insight="Feedback and value"] [data-tracking-status="not_measured"]');
    await lost.waitFor();
    assert.equal(await lost.locator('[data-tracking-note]').textContent(), `Not measured: ${mismatch.problem}`);
    const [baseline, now, change] = (await lost.locator('td').allTextContents()).slice(2);
    assert.equal(now, 'Not measured');
    for (const cell of [baseline, change]) assert.doesNotMatch(cell, /[0-9]/, 'no baseline and no change for a KPI that was not measured');
    const kept = page.locator('[data-tracking-status="measured"]');
    assert.deepEqual((await kept.locator('td').allTextContents()).slice(2), ['13', '11', '-1']); // REQ-821: no decimals (was 12.50, 11.25, -1.25)
    assert.equal(await kept.locator('[data-tracking-note]').count(), 0);
    await panelSettled(page);
    const contrast = await lowContrast(page, ['[data-tracking-status]']);
    assert.deepEqual(contrast.low, []);
    const value = page.getByRole('table', { name: 'Value of implemented use cases' });
    const order = () => value.locator('tbody tr').evaluateAll((rows) => rows.map((r) => r.dataset.trackingStatus));
    assert.deepEqual(await order(), ['not_measured', 'measured']);
    await value.locator('[data-grid-sort]', { hasText: 'Change' }).click();
    assert.deepEqual(await order(), ['measured', 'not_measured'], 'a KPI with no change sorts after one that has a change');
    await value.getByRole('button', { name: 'Filter Use case' }).click();
    await page.getByRole('dialog', { name: 'Filter Use case' }).getByLabel('Spot loss-making orders').check();
    await page.keyboard.press('Escape');
    assert.deepEqual(await order(), ['not_measured']);
    assert.equal(await value.getByRole('button', { name: 'Move the KPI column' }).count(), 1);
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of (404|500)/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('a use case card offers only Open notebook for its notebook: no preview, no instruction text, and no export is asked', async () => {
  const notebook = ['', 'Users', ['owner', 'example.com'].join('@'), 'inspire', 'Acme', 'N01-U03'].join('/');
  const instruction = `# Segment shoppers instruction\n${'Build the segments from the orders table. '.repeat(6)}`;
  const withNotebook = (extra) => ({ ...RESULTS, domains: RESULTS.domains.map((d) => ({ ...d,
    use_cases: d.use_cases.map((u) => (u.No === 'N01-U03' ? { ...u, notebook_path: notebook, ...extra } : u)) })) });
  const kinds = [['outline notebook', {}, 'Use case notebook'], ['Databricks AI notebook', { genie_instruction: instruction, has_genie_code: 'Y' }, 'Databricks AI Instruction']];
  for (const [label, extra, heading] of kinds) {
    const ui = await openUi('results', { ...STATE, results: withNotebook(extra) }, '', FAKE_CLOCK);
    const { page } = ui;
    const exports = watchAsks(page, (r) => new URL(r.url()).pathname === '/api/workspace/export');
    try {
      await ready(page);
      await openReader(page, card(page, 'Segment shoppers'));
      const section = page.locator('[data-use-case-notebook]');
      await section.waitFor({ timeout: 15000 });
      assert.match(await section.innerText(), new RegExp(`^${heading}`, 'i'), label);
      const open = section.getByRole('link', { name: 'Open notebook' });
      assert.equal(await open.count(), 1, `${label}: Open notebook is offered`);
      assert.equal(await open.getAttribute('href'), `https://workspace.example.com/#workspace/Workspace${notebook}`);
      assert.equal(await open.getAttribute('target'), '_blank');
      assert.deepEqual((await section.locator('a, button').allInnerTexts()).map((x) => x.trim()), ['Open notebook'], `${label}: Open notebook is the only option`);
      for (const name of ['Preview', 'Hide', 'Copy', 'Help']) assert.equal(await section.getByText(name, { exact: true }).count(), 0, `${label}: no ${name} (must-exclude)`);
      assert.equal(await section.locator('pre, table, h1, h2, h3').count(), 0, `${label}: no notebook preview renders (must-exclude)`);
      assert.equal(await page.getByText('Segment shoppers instruction').count(), 0, `${label}: the instruction text never renders on the card (must-exclude)`);
      await exports.quiet(1000);
      assert.equal(exports.sent.length, 0, `${label}: the card asks no export`);
      assert.deepEqual(ui.pageErrors.filter((e) => !/status of (404|500)/.test(e)), []);
    } finally {
      await ui.close();
    }
  }
});

// Resolves once the header cells and the Score and Value boxes report the same rectangles in two consecutive animation frames.
async function layoutSettled(page) {
  let previous = '';
  for (let i = 0; i < 100; i += 1) {
    const now = await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const rects = [...document.querySelectorAll('[data-use-case-head] [data-sort-head], [data-score-box], [data-value-box]')].slice(0, 16).map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.width]; });
      resolve(JSON.stringify(rects));
    }))));
    if (now === previous) return;
    previous = now;
  }
}

test('REQ-605 / T-605-01: at 1440 and 1280 the Score and Value boxes of the first 3 rows sit centred under their SCORE and VALUE headers', async () => {
  const ui = await openUi('results', STATE);
  const { page } = ui;
  try {
    await ready(page);
    for (const width of [1440, 1280]) {
      await page.setViewportSize({ width, height: 1000 });
      await layoutSettled(page); // REQ-605: wait for the reflow itself (two identical frames), not a fixed 300 ms that CPU rate 4 outruns
      const headOf = async (key) => { const b = await page.locator(`[data-use-case-head] [data-sort-head="${key}"]`).boundingBox(); return b.x + b.width / 2; };
      for (const [key, sel] of [['score', '[data-score-box]'], ['value', '[data-value-box]']]) {
        const h = await headOf(key);
        let seen = 0;
        for (let i = 0; i < 3; i += 1) {
          const box = cards(page).nth(i).locator(sel).first();
          if (!(await box.count())) continue;
          seen += 1;
          const b = await box.boundingBox();
          const c = b.x + b.width / 2;
          assert.ok(Math.abs(c - h) <= 8, `${width}px row ${i} ${key} box centre ${c.toFixed(1)} vs header centre ${h.toFixed(1)}`);
        }
        assert.ok(seen > 0, `${key} box measured in at least one of the first 3 rows`);
      }
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
