// REQ-138: the Monitor never shows a huge yellow banner of raw "GRANT READ METADATA ON TABLE ..." statements: plain words show, the statements wait behind Details.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const GRANTS = Array.from({ length: 8 }, (_, i) => `GRANT READ METADATA ON TABLE \`main\`.\`s\`.\`t${i}\` TO \`app-sp-id\``);

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-138: a launch with eight grant statements shows plain words on the Monitor, statements only under Details, at ${width}x${height}`, async () => {
    const ui = await openUi('launch', { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] },
      runAnswer: [200, { run_id: 99, session_id: 1, warnings: ['Some tables are not readable by the App yet.'], warning_details: GRANTS }] });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
      await page.locator('button[title="main"]').click();
      await page.locator('button[title="s"]').click();
      await page.locator('button[title="orders"]').click();
      await page.getByRole('button', { name: 'Start run' }).click();
      await page.locator('[data-launch-run-unsaved]').click();
      const banner = page.locator('[data-testid="launch-notes"]');
      await banner.waitFor({ timeout: 20000 });
      assert.match(await banner.innerText(), /Some tables are not readable by the App yet\./, 'the plain sentence shows');
      assert.doesNotMatch(await banner.innerText(), /GRANT/, 'no raw statement is visible in the banner');
      const box = await banner.boundingBox();
      assert.ok(box.height < 140, `the banner stays small (${Math.round(box.height)}px)`);
      assert.ok(box.x >= 0 && box.x + box.width <= width, 'the banner fits the window');
      const bg = await banner.evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.notEqual(bg, 'rgba(0, 0, 0, 0)', 'the banner keeps its warning fill');
      await banner.locator('summary, button').first().click();
      await until(async () => (await banner.innerText()).includes('GRANT READ METADATA'), 'the statements open under Details');
      assert.equal(ui.pageErrors.length, 0);
    } finally {
      await ui.close();
    }
  });
}
