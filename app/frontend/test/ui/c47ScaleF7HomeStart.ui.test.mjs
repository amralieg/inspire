// C47-SCALE-F7 (REQ-803): the start wizard opens without waiting for the runs list. A busy warehouse answers /api/inspire/sessions after 20-56 s;
// the Start button and the wizard must be there while the list is still loading. Written first, fails on the base.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
const HELD = []; // sessions requests that never answer until the test ends
const mount = (app) => {
  app.get('/api/inspire/sessions', (_req, res) => { HELD.push(res); });
};

test('F7: the wizard opens while the runs list has not answered', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    const { page } = ui;
    const start = page.locator('[data-start-new]').first();
    await start.waitFor({ timeout: 8000 });
    await start.click();
    await page.getByRole('dialog', { name: WIZ_TITLE }).waitFor({ timeout: 8000 });
    assert.ok(HELD.length > 0, 'the runs list was asked and is still unanswered');
  } finally {
    for (const res of HELD.splice(0)) res.end('{"sessions":[]}');
    await ui.close();
  }
});
