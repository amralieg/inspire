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
