import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openFolded, openUi, toSharedAccess, toSummary } from './uiSupport.mjs';
import { APP_STORAGE_LABEL } from '../../src/lib/implementWizard.js';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const probe = (data, status) => ({ me: { userName: OWNER, displayName: 'Owner' }, responses: { 'GET /api/2.0/postgres/projects': [data, status] } });

async function reviewRow(page) {
  await goToStep(page, 'Data');
  await goToStep(page, 'What to build');
  await toSharedAccess(page);
  await goToStep(page, 'Where it lives');
  await openFolded(page, APP_STORAGE_LABEL);
  await page.getByRole('region', { name: APP_STORAGE_LABEL }).getByRole('status').waitFor({ state: 'detached' });
  await toSummary(page);
  const row = page.locator('[data-picked-row="app_storage"]');
  await row.waitFor();
  return row;
}

test('Review names Fast pages (Lakebase) and explains why it is the recommended default over Delta', async () => {
  const ui = await openUi('wizard', probe({ projects: [] }, 200));
  try {
    const row = await reviewRow(ui.page);
    assert.equal((await row.locator('[data-picked-value]').innerText()).trim(), 'Fast pages (Lakebase)');
    const note = row.locator('[data-picked-note]');
    assert.equal(await note.count(), 1, 'the Lakebase line carries its explanation');
    const why = (await note.innerText()).trim();
    assert.match(why, /^Recommended and the default:/);
    assert.match(why, /fast copy of the tables in Lakebase, so pages open at once/);
    assert.match(why, /Delta/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('Delta keeps its own reason and shows no Lakebase recommendation (must-keep)', async () => {
  const ui = await openUi('wizard', probe({ error_code: 'ENDPOINT_NOT_FOUND' }, 404));
  try {
    const row = await reviewRow(ui.page);
    assert.match((await row.locator('[data-picked-value]').innerText()).trim(), /^Delta, because Lakebase is not available here/);
    assert.equal(await row.locator('[data-picked-note]').count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
