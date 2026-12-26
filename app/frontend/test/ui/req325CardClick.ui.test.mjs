import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const DATED = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-325: a real mouse click on empty card space, away from the tick button, ticks and unticks the Alert card at ${viewport.width}x${viewport.height}`, async () => {
    const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, columns: DATED });
    const { page } = ui;
    try {
      await page.setViewportSize(viewport);
      await goToStep(page, 'Data');
      await goToStep(page, 'What to build');
      const card = page.locator('[data-output="alert"]');
      const tick = card.getByRole('checkbox').first();
      const before = await tick.isChecked();
      const box = await card.boundingBox();
      await page.mouse.click(box.x + box.width - 6, box.y + box.height - 6);
      assert.equal(await tick.isChecked(), !before, 'a click in the card corner toggles it');
      const again = await card.boundingBox();
      await page.mouse.click(again.x + again.width - 6, again.y + again.height - 6);
      assert.equal(await tick.isChecked(), before, 'a second click toggles it back');
    } finally {
      await ui.close();
    }
  });
}
