// REQ-AUD-04 (D-C138-AUD04): the access answer found on an earlier step is reused by every later step at once; the per-step re-ask is only a fallback
// that refreshes it, so the person never sees the access notice vanish while the re-ask waits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const mountWith = (answers, delayAfterFirst) => (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
  let n = 0;
  app.post('/api/run/check', (_req, res) => {
    n += 1;
    const bad = answers[Math.min(n, answers.length) - 1];
    const send = () => res.json(bad.length ? { error: 'You can no longer read some tables.', unreadable_all: bad } : { permissions: [], warnings: [] });
    if (n > 2) setTimeout(send, delayAfterFirst); else send();
  });
};

async function pastData(answers, delay, noted = true) {
  const ui = await openUi('choose', { ...EMPTY, catalogs: ['main'] }, '&demo=1', { mount: mountWith(answers, delay) });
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
  await ui.page.waitForTimeout(1000); // the Data step's answer (readable) has come
  await next.click();
  if (noted) await dialog.locator('[data-data-access-note]').waitFor({ timeout: 15000 }); // the next step's ask names the unreadable table
  await dialog.getByRole('button', { name: 'Back', exact: true }).click(); // back to Data: its re-ask is the slow one
  return { ui, dialog };
}

test('REQ-AUD-04: the access notice found on one step is still shown at once on the step the person returns to while the re-ask waits', async () => {
  const { ui, dialog } = await pastData([[], ['main.s.secret'], ['main.s.secret']], 4000);
  try {
    assert.equal(await dialog.locator('[data-wiz-step="data"]').count(), 1, 'back on Data');
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 1500 }); // well before the delayed re-ask answers
    assert.match(await note.innerText(), /main\.s\.secret/);
  } finally { await ui.close(); }
});

test('REQ-AUD-04: a clean first answer shows no access notice on the step the person returns to, also while the re-ask waits', async () => {
  const { ui, dialog } = await pastData([[], [], []], 2500, false);
  try {
    await ui.page.waitForTimeout(1000);
    assert.equal(await dialog.locator('[data-data-access-note]').count(), 0);
  } finally { await ui.close(); }
});
