import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const DATED = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-325: a real click on the top-left corner, the title text and the centre of every choice card ticks and unticks it at ${viewport.width}x${viewport.height}`, async () => {
    const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, columns: DATED });
    const { page } = ui;
    try {
      await page.setViewportSize(viewport);
      await goToStep(page, 'Data');
      await goToStep(page, 'What to build');
      const ids = await page.locator('[data-output]').evaluateAll((els) => els.filter((el) => el.querySelector('input[type=checkbox], [role=checkbox]')).map((el) => el.getAttribute('data-output')));
      assert.ok(ids.length >= 2, `choice cards found: ${ids}`);
      for (const id of ids) {
        const card = page.locator(`[data-output="${id}"]`);
        const tick = card.getByRole('checkbox').first();
        const points = {
          'top-left corner': async () => { const b = await card.boundingBox(); return [b.x + 6, b.y + 6]; },
          'title text': async () => { const b = await card.locator('p, span, h3, h4').first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; },
          centre: async () => { const b = await card.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; },
        };
        for (const [name, point] of Object.entries(points)) {
          const before = await tick.isChecked();
          const [x, y] = await point();
          await page.mouse.click(x, y);
          assert.equal(await tick.isChecked(), !before, `${id}: a click on the ${name} toggles the card`);
          const [x2, y2] = await point();
          await page.mouse.click(x2, y2);
          assert.equal(await tick.isChecked(), before, `${id}: a second click on the ${name} toggles it back`);
        }
      }
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
