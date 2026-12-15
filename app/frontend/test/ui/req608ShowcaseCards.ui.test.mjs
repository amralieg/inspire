// REQ-608 (Amr YES): the demo bar shows its demos as visible icon cards, never a native select (walk608: 5 demo pages FAIL hiddenChoices 1).
// Fail-pre (c048bab06): ShowcaseBar.jsx rendered <select data-showcase-switch> so the probe reported "select(5): ...".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`demo bar at ${width}x${height}: 5 demos are visible cards, hiddenChoices 0, keyboard picks`, async () => {
    const ui = await openUi('showcaseBarSwitch');
    try {
      const { page } = ui;
      await page.setViewportSize({ width, height });
      const group = page.getByRole('radiogroup', { name: 'Choose a demo' });
      await group.waitFor();
      assert.equal(await page.locator('section[aria-label="Demo"] select').count(), 0, 'no native select');
      assert.equal(await group.getByRole('radio').count(), 5);
      const p = JSON.parse(await page.evaluate(PROBE));
      assert.deepEqual(p.hiddenChoices, [], 'hiddenChoices');
      assert.equal(await group.getByRole('radio', { name: 'Demo 1' }).getAttribute('aria-checked'), 'true');
      await group.getByRole('radio', { name: 'Demo 1' }).focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await group.getByRole('radio', { name: 'Demo 2' }).getAttribute('aria-checked'), 'true');
      await group.getByRole('radio', { name: 'Demo 4' }).click();
      assert.equal(await group.getByRole('radio', { name: 'Demo 4' }).getAttribute('aria-checked'), 'true');
    } finally { await ui.close(); }
  });
}
