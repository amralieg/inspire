import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const DATED = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-325: real mouse clicks on the Agentic App card hit the card, never a cover, and leave it included at ${viewport.width}x${viewport.height}`, async () => {
    const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, columns: DATED });
    const { page } = ui;
    try {
      await page.setViewportSize(viewport);
      await goToStep(page, 'Data');
      await goToStep(page, 'What to build');
      const card = page.locator('[data-output="app"]');
      await card.waitFor();
      const others = page.locator('[data-output]:not([data-output="app"])');
      const tickedOthers = () => others.evaluateAll((els) => els.map((e) => e.querySelector('input[type=checkbox]')?.checked ?? null));
      const before = await tickedOthers();
      const box = await card.boundingBox();
      const points = [[6, 6], [box.width / 2, box.height / 2], [box.width - 6, 6], [6, box.height - 6], [box.width - 6, box.height - 6]];
      for (const [dx, dy] of points) {
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-output]')?.getAttribute('data-output') ?? null, [box.x + dx, box.y + dy]);
        assert.equal(hit, 'app', `the point (${Math.round(dx)}, ${Math.round(dy)}) of the Agentic App card is the card, not something over it`);
        await page.mouse.click(box.x + dx, box.y + dy);
      }
      assert.equal(await card.count(), 1, 'the card is still there after real clicks');
      assert.equal(await card.getByRole('checkbox').count(), 0, 'the Agentic App card is always included: it has no tick that a click could lose');
      assert.deepEqual(await tickedOthers(), before, 'a click on the App card does not flip another card');
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
