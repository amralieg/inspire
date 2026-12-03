// REQ-608 S1 Start wizard chunk 3: proposal#7 (stepper+heading outside the scroll area), #14 (same steps on both paths), #15 (stepper label = short
// form of the heading), #20 (no stale side card), docs#9 (one fixed dialog size, footer never moves).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales'] };
const tbl = (n) => ({ level: 'table', name: n, fqn: `cat.sch.${n}`, in: true, reason: 'Business table', tables: 1, comment: 'A table' });
const RESULT = { partial: false, catalogs: [{ level: 'catalog', name: 'cat', fqn: 'cat', env: 'prod', kind: 'business', in: true, reason: 'Production', tables: 30,
  children: [{ level: 'schema', name: 'sch', fqn: 'cat.sch', kind: 'business', in: true, reason: 'Business schema', tables: 30, children: Array.from({ length: 30 }, (_, i) => tbl(`t${i}`)) }] }] };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(RESULT));
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
};
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ });
const norm = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

async function walk(ui, stops) {
  const { page } = ui;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('[data-start-new]').first().click();
  const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  const measure = async () => { await page.waitForTimeout(500); return dialog.evaluate((d) => {
    const r = d.getBoundingClientRect(); const nb = [...d.querySelectorAll('button')].find((b) => /^Next$|Find suitable/.test(b.textContent.trim()));
    const pills = d.querySelector('ol[aria-label="Steps"]'); const head = d.querySelector('[data-wiz-heading]');
    const scroller = d.querySelector('.overflow-y-auto');
    return { h: Math.round(r.height), top: Math.round(r.top), footer: nb ? Math.round(nb.getBoundingClientRect().top) : null,
      pillsInScroll: Boolean(scroller && scroller.contains(pills)), headInScroll: Boolean(scroller && scroller.contains(head)),
      labels: [...pills.querySelectorAll('li')].map((li) => li.textContent.replace(/^\s*\d+\.\s*/, '').trim()), current: pills.querySelector('[aria-current]')?.textContent.replace(/^\s*\d+\.\s*/, '').trim(),
      heading: head.textContent.trim(), text: d.innerText };
  }); };
  const out = [await measure()];
  await dialog.locator('[data-wiz-path="discover"]').click();
  out.push(await measure());
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
  await next(dialog).click();
  await dialog.locator('[data-wiz-step="data"]').locator('[data-wiz-kind="find"]').click();
  out.push(await measure());
  await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
  await next(dialog).click();
  await dialog.locator('[data-wiz-step="tree"]').locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  out.push(await measure());
  return out;
}

test('S1w: one fixed dialog; stepper and heading outside the scroll area; same steps; label = short heading; no stale side card', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    const [start, picked, data, tree] = await walk(ui);
    const all = [start, picked, data, tree];
    // docs#9: size and footer position never change
    for (const m of all) assert.deepEqual([m.h, m.top, m.footer], [start.h, start.top, start.footer], `fixed dialog on ${m.current}`);
    // proposal#7
    for (const m of all) { assert.equal(m.pillsInScroll, false, 'stepper outside scroll'); assert.equal(m.headInScroll, false, 'heading outside scroll'); }
    // proposal#14
    assert.equal(start.labels.length, 6); // RC7W-W1a-08: six pills, the Filters step shows under Links (was 7)
    assert.deepEqual(picked.labels, start.labels); assert.deepEqual(tree.labels, start.labels);
    // proposal#15: the pill label is the short form (first words) of its heading
    for (const m of [start, data, tree]) assert.ok(norm(m.heading).startsWith(norm(m.current)) || (m === start && norm(m.heading).split(' ').includes(norm(m.current))), // c23_wizflow e54d9aefc: the start heading is the question "How do you want to start?", its label the verb "Start"
     `label "${m.current}" is the short form of heading "${m.heading}"`);
    // proposal#20: no side card that says "holds N tables"
    for (const m of [data, tree]) assert.doesNotMatch(m.text, /\bholds\b/i);
  } finally { await ui.close(); }
});

// REQ-608 S1 chunk 4: home#18 (Next is the one primary button; while disabled, text says what unlocks it). proposal#1 is met on base: DataStep shows counts + View all.
test('S1w c4: step 1 a helper line says what unlocks the disabled Next', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    const { page } = ui;
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const nextBtn = dialog.getByRole('button', { name: 'Next', exact: true });
    assert.match(await dialog.locator('[data-wiz-footer-left]').innerText(), /Pick one to continue/);
    await dialog.locator('[data-wiz-path="discover"]').click();
    assert.match(await dialog.locator('[data-wiz-footer-left]').innerText(), /business name/i);
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    assert.equal(await dialog.locator('[data-wiz-footer-left]').count(), 0, 'no helper once Next is enabled');
    assert.equal(await nextBtn.isDisabled(), false);
    assert.equal(await nextBtn.evaluate((b) => getComputedStyle(b).backgroundColor !== getComputedStyle(document.body).backgroundColor), true, 'enabled Next is filled');
  } finally { await ui.close(); }
});
