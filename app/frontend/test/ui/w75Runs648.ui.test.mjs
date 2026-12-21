// W75 (REQ-648): the Runs page has an Active and a Deferred tab, and the top says the next best run and its benefit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const run = (id, order, status, extra = {}) => ({ plan_id: id, session_id: '7001', domain: `Dom${id}`, status, order, subdomains: [], core_tables: [`m.s.${id}`], context_tables: [], ...extra });
async function open(runs) {
  return openUi('runs', {}, '', { mount: (app) => { app.get('/api/inspire/runplans', (_req, res) => res.json({ runs })); } });
}
const ids = (page, tab) => page.locator('[data-run-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-run-row')));

test('REQ-648, C47-CUJ-A-A32: Active lists running, queued and finished runs; the Deferred tab lists the unticked ones', async () => {
  const ui = await open([run('a', 1, 'running'), run('b', 2, 'queued'), run('c', 3, 'done'), run('d', 4, 'deferred'), run('e', 5, 'deferred')]);
  const { page } = ui;
  try {
    await page.locator('[data-run-row="a"]').waitFor({ timeout: 15000 });
    assert.match(await page.locator('[data-runs-tab="active"]').innerText(), /Active \(3\)/);
    assert.match(await page.locator('[data-runs-tab="deferred"]').innerText(), /Deferred \(2\)/);
    assert.equal(await page.locator('[data-runs-tab="active"]').getAttribute('aria-selected'), 'true');
    assert.deepEqual((await ids(page)).sort(), ['a', 'b', 'c']);
    await page.locator('[data-runs-tab="deferred"]').click();
    await page.waitForFunction(() => document.querySelector('[data-run-row="d"]'), null, { timeout: 5000 });
    assert.deepEqual((await ids(page)).sort(), ['d', 'e']);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-648: the top names the next best run (first queued) and its benefit; with nothing queued it names the best deferred run', async () => {
  const ui = await open([run('a', 2, 'queued', { reason: 'Orders and returns align closely to the business' }), run('b', 1, 'queued', { reason: 'Billing is the best fit' }), run('z', 3, 'deferred', { reason: 'Later' })]);
  try {
    const line = ui.page.locator('[data-next-best-run]');
    await line.waitFor({ timeout: 15000 });
    assert.equal(await line.getAttribute('data-next-best-run'), 'b');
    assert.match(await line.innerText(), /Next best run: Domb.*Billing is the best fit/);
  } finally { await ui.close(); }
  const ui2 = await open([run('z', 3, 'deferred', { reason: 'Later' }), run('y', 2, 'deferred', { reason: 'Sooner' }), run('f', 1, 'done')]);
  try {
    const line = ui2.page.locator('[data-next-best-run]');
    await line.waitFor({ timeout: 15000 });
    assert.equal(await line.getAttribute('data-next-best-run'), 'y');
  } finally { await ui2.close(); }
  // a plan without a benefit text still names its next best run (the line is never dropped for a missing reason)
  const ui3 = await open([run('p', 2, 'deferred', { reason: '' }), run('q', 1, 'queued', { reason: '' })]);
  try {
    const line = ui3.page.locator('[data-next-best-run]');
    await line.waitFor({ timeout: 15000 });
    assert.equal(await line.getAttribute('data-next-best-run'), 'q');
    assert.match(await line.innerText(), /Next best run: Domq\./);
  } finally { await ui3.close(); }
});

test('REQ-648: an archived deferred run is never suggested as the next best run; the live deferred one is', async () => {
  const ui = await open([run('arch', 1, 'deferred', { label: 'Archived', reason: 'Old' }), run('live', 2, 'deferred', { reason: 'Fresh' })]);
  try {
    const line = ui.page.locator('[data-next-best-run]');
    await line.waitFor({ timeout: 15000 });
    assert.equal(await line.getAttribute('data-next-best-run'), 'live');
  } finally { await ui.close(); }
  const ui2 = await open([run('arch', 1, 'deferred', { label: 'Archived' })]);
  try {
    await ui2.page.locator('[data-run-row], [data-runs-tab="active"]').first().waitFor({ timeout: 15000 });
    assert.equal(await ui2.page.locator('[data-next-best-run]').count(), 0, 'nothing live to suggest');
  } finally { await ui2.close(); }
});
