import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER, built } from './implementFixtures.js';
import { closeBrowser, openBuild, openFeatures, until } from './uiSupport.mjs';

test.after(closeBrowser);

// F23: a page the App set aside "needs its use case built again"; Rebuild is offered and sends the App page again, though nothing else changed.
const NOTICE = 'page Churn needs its use case built again. The App keeps this page set aside until then.';
const stateWith = (page) => ({ me: { userName: OWNER, displayName: 'Owner' }, history: [built()], forwardedToken: 'person-token',
  appApi: { 'GET /api/app': [{ pages: [page] }] } });
const insertsOf = (made) => made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));

test('a use case whose page is set aside in its App offers Rebuild, and the rebuild retries the App', async () => {
  const ui = await openBuild(stateWith({ id: 'n01_u01', use_case_id: 'N01-U01', title: 'Churn', set_aside: NOTICE }));
  const { page, made } = ui;
  try {
    const dialog = await openFeatures(page);
    const rebuild = dialog.locator('[data-rebuild]');
    await until(async () => await rebuild.isEnabled(), 'Rebuild is enabled for a set-aside page');
    await rebuild.click();
    await until(() => insertsOf(made).length > 0, 'the rebuild records a new version');
    const spec = JSON.parse(insertsOf(made)[0].parameters.find((p) => p.name === 'spec').value);
    assert.ok(spec.retry_outputs.includes('app'), 'the App page is sent again');
  } finally {
    await ui.close();
  }
});

test('a use case whose page works keeps Rebuild off when nothing changed (must-keep)', async () => {
  const ui = await openBuild(stateWith({ id: 'n01_u01', use_case_id: 'N01-U01', title: 'Churn' }));
  try {
    const dialog = await openFeatures(ui.page);
    assert.equal(await dialog.locator('[data-rebuild]').isDisabled(), true);
  } finally {
    await ui.close();
  }
});
