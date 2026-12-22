import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };

async function shownTag(agentVersion) {
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json({ ...DEFAULTS, agentVersion }));
    app.get('/api/showcase', (_req, res) => res.json({}));
  };
  const ui = await openUi('app', {}, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().waitFor({ timeout: 20000 });
    const tags = ui.page.getByRole('contentinfo', { name: 'About go/inspire' }).locator('[data-release-tag]');
    return (await tags.count()) ? await tags.innerText() : null;
  } finally {
    await ui.close();
  }
}

test('REQ-234 must-fail: a server that sends no release tag leaves the footer without one (the probe sees null)', async () => {
  assert.equal(await shownTag(''), null);
});

test('REQ-234 must-keep: the real home footer shows the installed release tag', async () => {
  assert.equal(await shownTag('v1.5.3-rc.2'), 'v1.5.3-rc.2');
});
