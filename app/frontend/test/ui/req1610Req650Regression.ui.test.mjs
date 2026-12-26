import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

for (const width of [1440, 1280]) {
  test(`REQ-1610: REQ-650 ramp years use the full three-column row at ${width}`, async () => {
    const { ui, card, page } = await openCard(mountReq507({ puts: [] }));
    try {
      await page.setViewportSize({ width, height: 900 });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'economics:ramp');
      const metrics = await dialog.locator('[data-wizard-page="economics:ramp"]').evaluate((rampPage) => {
        const grid = rampPage.querySelector('[data-ramp-years]');
        const pageWidth = rampPage.getBoundingClientRect().width;
        const gridWidth = grid.getBoundingClientRect().width;
        const yearWidths = [...grid.children].map((year) => year.getBoundingClientRect().width);
        const gridTemplateColumns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean);
        return { pageWidth, gridWidth, yearWidths, gridTemplateColumns };
      });
      assert.equal(metrics.gridTemplateColumns.length, 3);
      assert.ok(metrics.gridWidth >= metrics.pageWidth * 0.95, `${metrics.gridWidth}px grid in ${metrics.pageWidth}px page`);
      assert.ok(Math.max(...metrics.yearWidths) - Math.min(...metrics.yearWidths) <= 2, JSON.stringify(metrics.yearWidths));
      assert.ok(metrics.yearWidths.every((yearWidth) => yearWidth >= metrics.pageWidth * 0.25), JSON.stringify(metrics.yearWidths));
    } finally {
      await ui.close();
    }
  });
}
