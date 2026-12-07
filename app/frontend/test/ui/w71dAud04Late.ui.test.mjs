// REQ-AUD-04: the run check is asked again on entering each Start wizard step after Data, so a table that became unreadable since the
// Data step shows the same access notice (Request access, Leave them out) before the person reaches Start.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const COUNTS = { main: { schemas: 1, tables: 3 } };
const mountWith = (answers) => (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: Object.entries(COUNTS).map(([name, c]) => ({ name, ...c })) }));
  let n = 0;
  app.post('/api/run/check', (_req, res) => { n += 1; const bad = answers[Math.min(n, answers.length) - 1]; res.json(bad.length ? { error: 'You can no longer read some tables.', unreadable_all: bad } : { permissions: [], warnings: [] }); });
};

async function pastData(answers) {
  const ui = await openUi('choose', { ...EMPTY, catalogs: ['main'] }, '&demo=1', { mount: mountWith(answers) });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  const next = dialog.getByRole('button', { name: 'Next', exact: true });
  await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
  await next.click();
  await dialog.locator('[data-wiz-path="discover"]').click();
  await next.click();
  const data = dialog.locator('[data-wiz-step="data"]');
  await data.waitFor();
  await data.locator('[data-wiz-kind="choose"]').click();
  await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
  await dialog.locator('[data-wiz-selection-counts]').filter({ hasText: /3 tables/ }).waitFor({ timeout: 15000 });
  await ui.page.waitForTimeout(500); // the Data step's own check has answered (readable)
  await next.click();
  return { ui, dialog };
}

test('REQ-AUD-04: a table that became unreadable after the Data step shows the access note on the next step, with Leave them out', async () => {
  const { ui, dialog } = await pastData([[], ['main.s.secret']]);
  try {
    assert.equal(await dialog.locator('[data-wiz-step="data"]').count(), 0, 'moved past Data');
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    assert.match(await note.innerText(), /main\.s\.secret/);
    await note.getByRole('button', { name: 'Leave them out' }).click();
    await note.waitFor({ state: 'detached', timeout: 5000 });
  } finally { await ui.close(); }
});

test('REQ-AUD-04: when every table stays readable the later step shows no access note', async () => {
  const { ui, dialog } = await pastData([[]]);
  try {
    await ui.page.waitForTimeout(800);
    assert.equal(await dialog.locator('[data-data-access-note]').count(), 0);
  } finally { await ui.close(); }
});
