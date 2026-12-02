import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, toDocuments, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { readerOf } from './reviewRows.mjs';

test.after(closeBrowser);

const list = (page) => page.getByRole('region', { name: 'Use case list' });
const cards = (page) => list(page).locator('[data-use-case-row]');
const shownNames = async (page) => (await cards(page).evaluateAll((els) => els.map((el) => el.innerText))).map((t) => ['Alpha basket', 'Middle stock', 'Twin one', 'Twin two', 'Zeta churn'].find((n) => t.includes(n)));

const uc = (no, name, extra = {}) => ({
  No: no, Name: name, Statement: `${name} for the business`, Solution: `Build ${name.toLowerCase()}`, 'Business Value': `${name} pays back`,
  'Tables Involved': 'main.s.orders', Priority: 'Medium', Quality: 'Medium', priority_score: '3.0', quality_score: '3.0', ...extra,
});

const LIST_RESULTS = {
  discovery_type: 'Deep',
  title: 'Acme Use Cases Catalog',
  domains: [
    { domain_name: 'Customer', use_cases: [
      uc('N01-U01', 'Zeta churn', { Subdomain: 'Retention', Priority: 'Very High', inspire_score: '9.0', best_of_best: 'Y', best_of_best_rank: '1', 'Analytics Technique': 'Classification' }),
      uc('N01-U02', 'Alpha basket', { Subdomain: 'Growth', inspire_score: '5.0', 'Analytics Technique': 'Clustering' }),
    ] },
    { domain_name: 'Supply', use_cases: [uc('N02-U01', 'Middle stock', { Subdomain: 'Inventory', inspire_score: '6.0', 'Analytics Technique': 'Forecasting' })] },
    { domain_name: 'Operations', use_cases: [
      uc('N03-U01', 'Twin one', { Subdomain: 'Shifts', inspire_score: '4.0' }),
      uc('N03-U01', 'Twin two', { Subdomain: 'Shifts', inspire_score: '3.5' }),
    ] },
    { domain_name: 'Empty', use_cases: [] },
  ],
  delivery_order: ['N02-U01', 'N09-U09', 'N02-U01'],
};

test('the Review list sorts, searches, clears and expands the way its labels say, and never counts what it does not show (must-exclude)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: LIST_RESULTS });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await cards(page).first().waitFor();
    await idle(page);

    await toView(page, 'Overview');
    assert.equal((await page.locator('[data-stat="Domains"] [data-stat-value]').innerText()).trim(), '3', 'a domain with no use case is not counted');

    const order = page.locator('[data-insight="Suggested build order"]');
    const text = await order.innerText();
    assert.doesNotMatch(text, /N09-U09/, 'an id the run does not hold never shows');
    assert.match(text, /1 use case\b/);

    await toView(page, 'Use cases');
    // sync runs#29/results#4 254f55cd0: the Sort select is now four icon chips (a radiogroup named Sort); same orders, same labels.
    const sort = { selectOption: ({ label }) => page.getByRole('radiogroup', { name: 'Sort' }).getByRole('radio', { name: new RegExp(`^${label.replace('Sort: ', '').replace(/ \(.*$/, '')}`) }).click() };
    await sort.selectOption({ label: 'Sort: Name' });
    assert.deepEqual(await shownNames(page), ['Alpha basket', 'Middle stock', 'Twin one', 'Twin two', 'Zeta churn'], 'Sort: Name sorts by name, Best of Best included');
    await sort.selectOption({ label: 'Sort: Domain' });
    assert.deepEqual((await shownNames(page)).slice(0, 2).sort(), ['Alpha basket', 'Zeta churn'], 'Customer comes first under Sort: Domain');
    assert.deepEqual((await shownNames(page)).slice(-1), ['Middle stock'], 'Supply comes last under Sort: Domain');
    await sort.selectOption({ label: 'Sort: Priority tier' });
    assert.equal((await shownNames(page))[0], 'Zeta churn', 'the Very High use case leads under Sort: Priority tier');
    await sort.selectOption({ label: 'Sort: Inspire score (high → low)' });

    const search = page.getByRole('textbox', { name: 'Search use cases' });
    assert.ok((await search.boundingBox()).width >= 200, 'the search box keeps room to type at 1280 px');
    await search.fill('clustering');
    assert.deepEqual(await shownNames(page), ['Alpha basket'], 'search finds the technique shown on the card');
    await search.fill('Supply');
    assert.deepEqual(await shownNames(page), ['Middle stock'], 'search finds the domain shown on the card');
    await search.fill('');

    await page.getByRole('button', { name: /^More filters/ }).click(); // c25_declutter: Favorites sits behind More filters
    await page.getByRole('button', { name: 'Show favorites only' }).click();
    await list(page).getByText('No use cases match your filters').waitFor();
    await page.getByRole('button', { name: 'Clear all filters' }).click();
    await cards(page).first().waitFor();
    assert.equal(await cards(page).count(), 5, 'Clear all filters brings every use case back after Favorites only');
    assert.equal(await page.getByRole('button', { name: 'Show favorites only' }).getAttribute('aria-pressed'), 'false');

    await cards(page).filter({ hasText: 'Twin one' }).first().locator('[data-row-name]').click();
    await readerOf(page).waitFor();
    assert.notEqual(await cards(page).filter({ hasText: 'Twin one' }).first().getAttribute('data-open'), null);
    assert.equal(await cards(page).filter({ hasText: 'Twin two' }).first().getAttribute('data-open'), null, 'two use cases that share a number open one at a time');
    assert.match(await readerOf(page).innerText(), /Twin one/, 'the reader holds the one that was opened');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Review files offer Open only where a browser can show the file, give small files a real size, and say why a download failed (must-exclude)', async () => {
  const folder = '/Workspace/Users/someone/inspire/acme';
  const files = {
    'Acme-dbx_inspire.pdf': { size: 4096 },
    'Acme-dbx_inspire.xlsx': { size: 8192 },
    'Acme-deck.pptx': { size: 300 },
  };
  const mount = (app) => {
    app.get('/api/workspace/list', (_req, res) => res.json({ files: Object.entries(files).map(([name, f]) => ({ name, path: `${folder}/${name}`, is_directory: false, file_size: f.size })) }));
    app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body?.folder}/${req.body?.name}`, name: req.body?.name, size: 1 }));
    app.get('/api/workspace/export', (_req, res) => res.status(404).json({ error: 'File not found' }));
  };
  const sessions = REVIEW_STATE.sessions.map((s) => (s.session_id === '42' ? { ...s, generation_path: folder, widget_values: { ...s.widget_values, generation_path: folder } } : s));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions }, '', { mount });
  const { page } = ui;
  try {
    await cards(page).first().waitFor();
    await toDocuments(page);
    await page.getByRole('region', { name: 'Documents' }).waitFor();
    await idle(page);
    assert.ok(await page.getByRole('button', { name: 'Open Acme-dbx_inspire.pdf' }).count() > 0, 'a PDF opens in a tab');
    assert.equal(await page.getByRole('button', { name: 'Open Acme-dbx_inspire.xlsx' }).count(), 0, 'an Excel file is never offered to open in a tab');
    assert.equal(await page.getByRole('button', { name: 'Open Acme-deck.pptx' }).count(), 0);
    const tree = page.locator('[data-doc-file="Acme-deck.pptx"]');
    assert.match(await tree.innerText(), /300 B/, 'a 300 byte file never reads 0KB');
    assert.doesNotMatch(await tree.innerText(), /\b0KB\b/);
    await page.getByRole('button', { name: 'Download Acme-dbx_inspire.xlsx' }).first().click();
    const problem = page.locator('[data-file-problem]');
    await problem.waitFor({ timeout: 15000 });
    assert.match(await problem.innerText(), /Inspire could not download Acme-dbx_inspire\.xlsx: File not found\./);
    await problem.getByRole('button', { name: 'Dismiss' }).click();
    assert.equal(await problem.count(), 0);
    await page.getByRole('button', { name: 'Open Acme-dbx_inspire.pdf' }).first().click();
    await problem.waitFor({ timeout: 15000 });
    assert.match(await problem.innerText(), /Inspire could not open Acme-dbx_inspire\.pdf: File not found\./);
    assert.equal(page.context().pages().length, 1, 'a failed Open leaves no empty tab behind');
    assert.deepEqual(ui.pageErrors.filter((e) => !/404/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('Review names every document a language did not get, counts High priority by the tier on the pills, and keeps "Every step of the run finished" for a clean run (must-exclude)', async () => {
  const pills = {
    ...LIST_RESULTS,
    domains: [{ domain_name: 'Customer', use_cases: [
      uc('N01-U01', 'Zeta churn', { Priority: 'Ultra High', inspire_score: '2.0' }),
      uc('N01-U02', 'Alpha basket', { Priority: 'Ultra High', inspire_score: '3.0' }),
      uc('N01-U03', 'Middle stock', { Priority: 'Low', inspire_score: '9.0' }),
    ] }],
    delivery_order: [],
    run_status: 'warning',
    run_message: 'Completed with warnings: 2 artifact steps failed: CSV Catalog (Arabic), Use Case Excel (Arabic)',
    failed_steps: [
      { step: 'CSV Catalog', language: 'Arabic', error: 'the CSV Catalog for Arabic has no use cases to write' },
      { step: 'Use Case Excel', language: 'Arabic', error: 'the Use Case Excel for Arabic has no use cases to write' },
      { step: 'CSV Catalog', language: 'Arabic', error: 'again' },
    ],
    translation_gaps: { Arabic: { artifacts_in_english: ['Databricks AI notebooks'] } },
  };
  const warned = await openUi('results', { ...REVIEW_STATE, results: pills });
  try {
    const { page } = warned;
    await cards(page).first().waitFor();
    await toView(page, 'Overview');
    assert.equal((await page.locator('[data-stat="High Priority"] [data-stat-value]').innerText()).trim(), '2', 'two Ultra High pills, never 0');
    await toView(page, 'Overview');
    const done = page.locator('[data-testid="execution-complete"]');
    assert.equal(await done.getAttribute('data-status'), 'warning');
    const missing = page.getByRole('list', { name: 'Documents the run did not write' });
    assert.deepEqual((await missing.locator('li').allInnerTexts()).map((t) => t.trim()), [
      'Not written in Arabic: CSV.',
      'Written in English only, not in Arabic: Databricks AI notebooks.',
      'Open the run log to see why.',
    ]);
    assert.equal(await page.getByText('Every step of the run finished.').count(), 0, 'a run that missed documents never says every step finished');
    assert.deepEqual(warned.pageErrors, []);
  } finally {
    await warned.close();
  }
  const clean = await openUi('results', { ...REVIEW_STATE, results: { ...LIST_RESULTS, run_status: 'success' } });
  try {
    await cards(clean.page).first().waitFor();
    await toView(clean.page, 'Overview');
    assert.equal(await clean.page.getByText('Every step of the run finished.').count(), 1);
    assert.equal(await clean.page.getByRole('list', { name: 'Documents the run did not write' }).count(), 0, 'a clean run lists nothing (must-exclude)');
  } finally {
    await clean.close();
  }
});

test('on a run whose priority is a number, the priority pills, the priority filter and Sort: Priority tier use the tier of each score, and a 6.0 is not in High (must-exclude)', async () => {
  const numeric = {
    ...LIST_RESULTS,
    domains: [{ domain_name: 'Customer', use_cases: [
      uc('N01-U01', 'Middle stock', { Priority: 6.0, Quality: 'Medium', inspire_score: '6.0' }),
      uc('N01-U02', 'Alpha basket', { Priority: 7.6, Quality: 'High', inspire_score: '7.5' }),
      uc('N01-U03', 'Zeta churn', { Priority: 9.3, Quality: 'Ultra High', inspire_score: '9.34' }),
      uc('N01-U04', 'Twin one', { Priority: '8.2', Quality: 'Very High', inspire_score: '8.2' }),
    ] }],
    delivery_order: [],
  };
  const ui = await openUi('results', { ...REVIEW_STATE, results: numeric });
  const { page } = ui;
  try {
    await cards(page).first().waitFor();
    await idle(page);
    await page.getByRole('button', { name: /^More filters/ }).click(); // REQ-510 L5: the priority pills sit under More filters
    const pill = (name) => page.getByRole('button', { name: new RegExp(`^${name}\\s*\\d+$`) });
    for (const [name, count] of [['U-High', 1], ['V-High', 1], ['High', 1], ['Medium', 1]]) {
      assert.match((await pill(name).innerText()).replace(/\s+/g, ' '), new RegExp(`${count}$`), `${name} pill counts ${count}`);
    }
    assert.equal(await pill('Low').count(), 0, 'no pill for a tier no use case has');
    await toView(page, 'Overview');
    assert.equal((await page.locator('[data-stat="High Priority"] [data-stat-value]').innerText()).trim(), '3', 'High, Very High and Ultra High, not the 6.0');
    await toView(page, 'Use cases');
    await pill('High').click();
    assert.deepEqual(await shownNames(page), ['Alpha basket'], 'the High filter shows the High use case and not the 6.0 (must-exclude)');
    await pill('High').click();
    // sync runs#29/results#4 254f55cd0: the Sort select is now four icon chips (a radiogroup named Sort); same orders, same labels.
    const sort = { selectOption: ({ label }) => page.getByRole('radiogroup', { name: 'Sort' }).getByRole('radio', { name: new RegExp(`^${label.replace('Sort: ', '').replace(/ \(.*$/, '')}`) }).click() };
    await sort.selectOption({ label: 'Sort: Priority tier' });
    assert.deepEqual(await shownNames(page), ['Zeta churn', 'Twin one', 'Alpha basket', 'Middle stock'], 'Sort: Priority tier orders by the tier of each score');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
