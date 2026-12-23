// REQ-610: the Overview lists every use case in a table (ID, domain, use case, score, value), each column sortable, with an Excel download of the rows.
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { closeBrowser, toView, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { SCORED, mountReview } from './req512Support.mjs';

test.after(closeBrowser);

const open = async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount: mountReview });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  await toView(ui.page, 'Overview');
  return ui;
};
const column = (page, i) => page.locator('[data-overview-row]').evaluateAll((rows, n) => rows.map((r) => r.children[n].textContent.trim()), i);

test('REQ-610: the Overview table has the five columns, sorts by clicking a header, and downloads an .xlsx', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const table = page.locator('[data-overview-table]');
    await table.waitFor({ timeout: 10000 });
    assert.deepEqual(await table.locator('th').allTextContents(), ['ID', 'Domain', 'Use case', 'Score', 'Value']);
    const rows = await page.locator('[data-overview-row]').count();
    assert.ok(rows >= 2, 'every use case is a row');
    await table.locator('[data-sort="name"]').click();
    const asc = await column(page, 2);
    assert.deepEqual(asc, [...asc].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })));
    await table.locator('[data-sort="name"]').click();
    assert.deepEqual(await column(page, 2), [...asc].reverse());
    assert.equal(await table.locator('th[aria-sort="descending"]').count(), 1);
    await table.locator('[data-sort="score"]').click();
    const scores = (await column(page, 3)).filter((s) => s !== '-').map(Number);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a), 'score opens high to low');
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-overview-excel]').click()]);
    assert.match(download.suggestedFilename(), /\.xlsx$/);
  } finally {
    await ui.close();
  }
});

// The fixture's real values: Customer holds N01-U01..U04, Supply holds N02-U01..U02; scores are SCORES in req512Support.
const FIXTURE = [
  ['Predict churn', 'Customer', '7.4'], ['Score upsell', 'Customer', '8.1'], ['Segment shoppers', 'Customer', '5.2'],
  ['Price elasticity', 'Customer', '6.0'], ['Forecast stock', 'Supply', '9.0'], ['Spot late suppliers', 'Supply', '4.5'],
];

test('REQ-610 content: every row shows its real domain, name and score; name and score sorts give the exact order; search narrows to a strict subset', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const table = page.locator('[data-overview-table]');
    const names = await column(page, 2);
    const domains = await column(page, 1);
    const scores = await column(page, 3);
    assert.equal(names.length, FIXTURE.length);
    assert.ok(names.filter((n) => n !== '-').length >= 2 && domains.filter((d) => d !== '-').length >= 2 && scores.filter((s) => s !== '-').length >= 2, 'at least 2 rows carry real cells');
    assert.ok(new Set(names).size >= 2 && new Set(domains).size >= 2 && new Set(scores).size >= 2, 'the cells hold distinct values');
    names.forEach((n, i) => assert.deepEqual([n, domains[i], scores[i]], FIXTURE.find((f) => f[0] === n), `row ${i} shows its fixture values`));
    await table.locator('[data-sort="name"]').click();
    assert.deepEqual(await column(page, 2), ['Forecast stock', 'Predict churn', 'Price elasticity', 'Score upsell', 'Segment shoppers', 'Spot late suppliers']);
    await table.locator('[data-sort="score"]').click();
    assert.deepEqual(await column(page, 3), ['9.0', '8.1', '7.4', '6.0', '5.2', '4.5']);
    assert.deepEqual(await column(page, 2), ['Forecast stock', 'Score upsell', 'Predict churn', 'Price elasticity', 'Segment shoppers', 'Spot late suppliers']);
    await page.locator('[data-overview-search]').fill('CHURN');
    assert.deepEqual(await column(page, 2), ['Predict churn']);
    await page.locator('[data-overview-search]').fill('supply');
    const shown = await column(page, 2);
    assert.ok(shown.length > 0 && shown.length < FIXTURE.length, 'search shows fewer rows than all');
    assert.deepEqual(shown, ['Forecast stock', 'Spot late suppliers']);
  } finally {
    await ui.close();
  }
});

// The fixture's Value cells (TOTALS in req512Support): three use cases carry an amount, three carry none and show '-'.
const VALUE_BY_NAME = { 'Predict churn': '$3.2M', 'Score upsell': '$2.4M', 'Segment shoppers': '$1.1M', 'Price elasticity': '-', 'Forecast stock': '-', 'Spot late suppliers': '-' };

test('REQ-610 value: each row shows its exact Value cell, and the Value header sorts high to low then low to high with blanks last', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const names = await column(page, 2);
    const values = await column(page, 4);
    assert.equal(values.length, Object.keys(VALUE_BY_NAME).length);
    names.forEach((n, i) => assert.equal(values[i], VALUE_BY_NAME[n], `${n} shows its Value cell`));
    assert.equal(values.filter((v) => v === '-').length, 3, 'three rows have no value');
    const sort = page.locator('[data-overview-table] [data-sort="value"]');
    await sort.click();
    assert.equal(await page.locator('[data-overview-table] th[aria-sort="descending"]').count(), 1);
    assert.deepEqual(await column(page, 4), ['$3.2M', '$2.4M', '$1.1M', '-', '-', '-']);
    assert.deepEqual((await column(page, 2)).slice(0, 3), ['Predict churn', 'Score upsell', 'Segment shoppers'], 'Value high to low');
    await sort.click();
    assert.equal(await page.locator('[data-overview-table] th[aria-sort="ascending"]').count(), 1);
    assert.deepEqual(await column(page, 4), ['$1.1M', '$2.4M', '$3.2M', '-', '-', '-']);
    assert.deepEqual((await column(page, 2)).slice(0, 3), ['Segment shoppers', 'Score upsell', 'Predict churn'], 'Value low to high, blanks stay last');
  } finally {
    await ui.close();
  }
});

// The IDs of the Use cases sheet's rows (the second sheet, after the Summary), in workbook order, read from the downloaded file.
const sheetIds = async (download, ids) => {
  const zip = await JSZip.loadAsync(await readFile(await download.path()));
  const xml = await zip.file('xl/worksheets/sheet2.xml').async('string');
  const shared = [...(await zip.file('xl/sharedStrings.xml').async('string')).matchAll(/<si>(.*?)<\/si>/gs)].map((x) => [...x[1].matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join(''));
  const cells = [...xml.matchAll(/<c ([^>]*)>(?:<f>[^<]*<\/f>)?<v>([^<]*)<\/v><\/c>/g)].map((c) => (/\bt="s"/.test(c[1]) ? shared[Number(c[2])] : c[2]));
  return cells.filter((v) => ids.includes(v));
};

test('REQ-610 search: typing filters rows on id, domain or name; the count and the workbook follow the filtered, sorted rows', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const all = await column(page, 0);
    const names = await column(page, 2);
    const term = names[0].slice(1, 4).toUpperCase(); // case-insensitive
    await page.locator('[data-overview-search]').fill(term);
    const ids = await column(page, 0);
    const shownNames = await column(page, 2);
    const domains = await column(page, 1);
    assert.ok(ids.length >= 1 && ids.length <= all.length);
    ids.forEach((id, i) => assert.ok([id, domains[i], shownNames[i]].some((t) => t.toLowerCase().includes(term.toLowerCase())), `row ${id} matches`));
    assert.match(await page.locator('[data-overview-table] p').first().innerText(), new RegExp(`^${ids.length}( of ${all.length})? use cases`));
    await page.locator('[data-overview-search]').fill('zzzz-no-such-use-case');
    assert.equal(await page.locator('[data-overview-row]').count(), 0);
    assert.equal(await page.locator('[data-overview-excel]').isDisabled(), true);
    await page.locator('[data-overview-search]').fill('');
    await page.locator('[data-overview-table] [data-sort="value"]').click();
    const onScreen = await column(page, 0);
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-overview-excel]').click()]);
    assert.deepEqual(await sheetIds(download, onScreen), onScreen, 'the workbook rows follow the on-screen order after a Value sort');
    await page.locator('[data-overview-search]').fill(term);
    const filtered = await column(page, 0);
    const [d2] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-overview-excel]').click()]);
    assert.deepEqual(await sheetIds(d2, all), filtered, 'the workbook holds exactly the filtered rows');
  } finally {
    await ui.close();
  }
});

test('REQ-610 must-keep: the Story panel and the Documents panel still render', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    assert.equal(await page.locator('[data-overview-table]').count(), 1, 'the table opens with the Story, not as a third panel');
    assert.equal(await page.locator('[data-overview-panel]').count(), 2);
    assert.equal(await page.locator('[data-overview-panel="story"]').getAttribute('aria-current'), 'page');
    await page.locator('[data-overview-panel="documents"]').click();
    assert.equal(await page.locator('[data-overview-panel="documents"]').getAttribute('aria-current'), 'page');
  } finally {
    await ui.close();
  }
});
