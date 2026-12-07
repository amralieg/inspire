import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, goToStep, openFolded, openRow, openUi, toSummary, until } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');

test('when the App cannot create the use case schema the tables go to the go/inspire schema and Build stays enabled', async () => {
  const ui = await openUi('wizard', {
    me: { userName: OWNER, displayName: 'Owner' }, forwardedToken: 'person-tok', dbToken: 'person-tok', catalogs: ['main'], schemas: { main: ['inspire'] },
    statements: { 'information_schema.schema_tags': () => ({ rows: [{ kind: 'right', schema_name: '', value: 'CREATE_SCHEMA' }] }) },
  });
  const { page } = ui;
  try {
    await goToStep(page, 'Results');
    await openFolded(page, 'Result table');
    await openRow(page, 'result table');
    await page.locator('input[name="result-place"][value="own"]').waitFor();
    await page.route('**/api/inspire/implement/create-schema**', (route) => route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'Access to catalog main was refused' }) }));
    await page.getByRole('button', { name: 'Next' }).click();
    await page.locator('[data-schema-job]').waitFor({ timeout: 20000 });
    assert.match(await page.locator('[data-schema-job]').innerText(), /go\/inspire database schema/, 'the fallback is told');
    await toSummary(page);
    await until(async () => (await page.getByRole('button', { name: BUILD_IT, exact: true }).count()) === 1, 'the Build button', 15000);
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled(), false, 'the supported fallback does not block Build');
  } finally {
    await ui.close();
  }
});
