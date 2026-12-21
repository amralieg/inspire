import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER } from './implementFixtures.js';
import { closeBrowser, nextUntil, openUi } from './uiSupport.mjs';

// REQ-037: a source the App cannot read must not stop Next. The wizard reaches its last step and shows the refusal there.
test.after(closeBrowser);

const APP_TOKEN = 'tok';
const PERSON = 'person-tok';
const SCIM = ({ token, path }) => (path.includes('/scim/v2/Me')
  ? [token === APP_TOKEN ? { displayName: 'inspire-manual', applicationId: 'app-sp-id' } : { userName: OWNER, displayName: 'Owner' }]
  : undefined);
const REASON = 'The App cannot read its sources yet, so the build cannot start. Grant access first, then build.';
const ACCESS = 'Let go/inspire read these tables';
const DENIED = "PERMISSION_DENIED: User does not have SELECT on Table 'main.sales.orders'.";

const open = (overrides) => openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, ...overrides });

async function walkToLastStep(ui) {
  await ui.page.getByRole('dialog').first().waitFor();
  await nextUntil(ui.page, 'Review & build');
}

test('Next walks every step to the last one when the App cannot read the source, and the refusal and access action show there (fails before the fix)', async () => {
  const ui = await open({
    tokenKind: 'app', workspace: SCIM, forwardedToken: PERSON, abacUnreadable: true, abacUnreadableAppOnly: true,
    sqlDeniedFor: { [APP_TOKEN]: { 'COUNT(*)': DENIED } },
  });
  const { page } = ui;
  try {
    await walkToLastStep(ui);
    await page.locator('[data-source-refused]').waitFor({ timeout: 20000 });
    assert.equal((await page.locator('[data-source-refused]').innerText()).trim(), REASON);
    assert.ok(await page.getByRole('button', { name: ACCESS, exact: true }).count() > 0, 'the access action is shown');
    // The refused count is a real 403 the browser logs; anything else is a defect.
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 403/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('a readable source walks to the last step with no refusal (must-exclude control)', async () => {
  const ui = await open({});
  const { page } = ui;
  try {
    await walkToLastStep(ui);
    assert.equal(await page.locator('[data-source-refused]').count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
