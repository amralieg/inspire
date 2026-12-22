// REQ-AUD-08 (Amr): "if you have an app deployed for a use case show it to me, I want to run it". A use case with a deployed App shows an
// Open App link that opens that App in a new tab; a use case with no App URL shows none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { STUDIO_STATE, built } from './implementFixtures.js';

test.after(closeBrowser);

const URL_OF_APP = 'https://churn-desk-1.aws.databricksapps.com';

async function openLink(history) {
  const ui = await openUi('implement', { ...STUDIO_STATE, history });
  try {
    await ui.page.locator('header[data-pinned-name]').waitFor({ timeout: 20000 });
    await ui.page.locator('header[data-pinned-name] [data-vibe-features]').waitFor({ timeout: 20000 });
    const link = ui.page.locator('header[data-pinned-name] [data-open-app]');
    const count = await link.count();
    return { count, href: count ? await link.getAttribute('href') : null, target: count ? await link.getAttribute('target') : null, text: count ? (await link.innerText()).trim() : '' };
  } finally { await ui.close(); }
}

test('REQ-AUD-08 must-fail: a use case with a deployed App shows Open App, pointing at that App, in a new tab', async () => {
  const got = await openLink([built()]);
  assert.equal(got.count, 1, 'one Open App link');
  assert.equal(got.href, URL_OF_APP);
  assert.equal(got.target, '_blank');
  assert.match(got.text, /Open App/);
});

test('REQ-AUD-08 must-keep: a use case with no App URL shows no Open App link', async () => {
  assert.equal((await openLink([built({ app_url: '' })])).count, 0);
});
