import test from 'node:test';
import assert from 'node:assert/strict';
import { built, builtSpec } from './implementFixtures.js';
import { closeBuild, closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const MVP = '/Workspace/Users/someone/acme/session_42/Customer/N01-U01/mvp';

const COLUMNS = { app: ['app_name', 'app_url'], dashboard: ['dashboard_id', 'dashboard_url'], genie_space: ['genie_space_id', 'genie_space_url'] };

function sceneWithout(output) {
  const spec = builtSpec();
  const outputs = { ...spec.outputs, [output]: false };
  const assets = JSON.parse(built().asset_status);
  delete assets[output];
  const row = built({ spec_json: JSON.stringify({ ...spec, outputs }), notebook_path: `${MVP}/v1/N01-U01 Predict churn`, asset_status: JSON.stringify(assets), ...Object.fromEntries(COLUMNS[output].map((c) => [c, null])) });
  return { history: [row] };
}

for (const output of ['dashboard']) {
  test(`REQ-1565 Add the ${output} tile opens the wizard with that output ticked, so the build changes something`, async () => {
    const ui = await openUi('implement', sceneWithout(output));
    try {
      await closeBuild(ui.page);
      await ui.page.locator(`[data-asset-tile="${output}"] [data-tile-add]`).click({ timeout: 20000 });
      const card = ui.page.locator(`[data-output="${output}"] [data-output-card]`);
      await card.waitFor({ timeout: 20000 });
      assert.equal(await card.isChecked(), true);
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}

test('REQ-1565 Add the App on a build without one opens the wizard with the App card always on', async () => {
  const ui = await openUi('implement', sceneWithout('app'));
  try {
    await closeBuild(ui.page);
    await ui.page.locator('[data-asset-tile="app"] [data-tile-add]').click({ timeout: 20000 });
    const card = ui.page.locator('[data-output="app"]');
    await card.waitFor({ timeout: 20000 });
    assert.match(await card.innerText(), /App with Genie/);
    assert.equal(await card.locator('[data-output-card]').count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
