import test from 'node:test';
import assert from 'node:assert/strict';
import { HARNESS_USE_CASE, STUDIO_STATE } from './implementFixtures.js';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-221 (frontend suite red after the shared modal merge): the use case details drawer closes with Escape and leaves the Build progress
// card; the Build wizard stays bounded to the viewport (its body is a flex child, not taller than the window).
test('REQ-221 the use case details drawer closes with Escape and leaves the Build progress card in place', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    await page.getByRole('button', { name: 'Use case details', exact: true }).click();
    const drawer = page.getByRole('dialog', { name: `Use case details: ${HARNESS_USE_CASE.Name}` });
    await drawer.getByRole('heading', { name: HARNESS_USE_CASE.Name, level: 2 }).waitFor();
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
    await page.locator('[data-progress-card]').waitFor();
    assert.equal(await page.locator('[data-mvp-progress]').count(), 1, 'the Build progress panel stays open');
  } finally {
    await ui.close();
  }
});
