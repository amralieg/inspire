import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { openReader, closeReader } from './reviewRows.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const cardOf = (page, no) => page.locator(`[data-use-case-no="${no}"]`);
const shownNos = (page) => page.locator('[data-use-case-no]').evaluateAll((els) => els.map((el) => el.getAttribute('data-use-case-no')));
const view = (page, id) => page.locator(`[data-archive-view="${id}"]`);

const serverArchive = (saved, posts) => async (page) => {
  await page.route('**/api/inspire/usecase-archive', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    posts.push(body);
    saved.set(body.use_case_id, body.archived);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, ...body }) });
  });
  await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const rows = (body.usecases || []).filter((row) => !saved.has(String(row.id)));
    const usecases = [...rows, ...[...saved].map(([id, archived]) => ({ id, No: id, session_id: '42', archived }))];
    await route.fulfill({ response, json: { ...body, usecases } });
  });
};

test('REQ-020: Archive and Unarchive are saved on the server for the use case, not only in this browser', async () => {
  const saved = new Map();
  const posts = [];
  const ui = await openUi('results', REVIEW_STATE, '', { init: serverArchive(saved, posts) });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await cardOf(page, 'N01-U01').waitFor();
    await idle(page);
    await page.getByRole('button', { name: /^Advanced/ }).click();
    const before = await shownNos(page);
    await (await openReader(page, cardOf(page, 'N01-U01'))).getByRole('button', { name: 'Archive use case' }).click();
    if (await page.locator('[data-review-reader]').count()) await closeReader(page);
    await until(async () => posts.length === 1 && !(await shownNos(page)).includes('N01-U01'));
    assert.equal(posts[0].use_case_id, 'N01-U01');
    assert.equal(posts[0].archived, true);
    assert.ok(posts[0].session_id && posts[0].inspire_database && posts[0].warehouse_id, JSON.stringify(posts[0]));
    assert.match(await view(page, 'archived').innerText(), /1$/);

    await view(page, 'archived').click();
    await until(async () => (await shownNos(page)).join() === 'N01-U01');
    await (await openReader(page, cardOf(page, 'N01-U01'))).getByRole('button', { name: 'Unarchive use case' }).click();
    if (await page.locator('[data-review-reader]').count()) await closeReader(page);
    await until(async () => posts.length === 2 && saved.get('N01-U01') === false);
    assert.equal(posts[1].archived, false);
    await view(page, 'active').click();
    await until(async () => (await shownNos(page)).length === before.length);
  } finally {
    await ui.close();
  }
});

test('REQ-020: a use case another person archived opens in the Archived view in a fresh browser (must-keep: the others stay Active)', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { init: serverArchive(new Map([['N01-U01', true]]), []) });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-use-case-no]').first().waitFor();
    await idle(page);
    await page.getByRole('button', { name: /^Advanced/ }).click();
    await until(async () => (await shownNos(page)).length > 0 && !(await shownNos(page)).includes('N01-U01'));
    assert.match(await view(page, 'archived').innerText(), /1$/);
    await view(page, 'archived').click();
    await until(async () => (await shownNos(page)).join() === 'N01-U01');
  } finally {
    await ui.close();
  }
});
