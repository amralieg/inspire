import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toSummary } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };

for (const viewport of [{ width: 1280, height: 800 }, { width: 1024, height: 800 }]) {
  test(`REQ-194: at ${viewport.width}px every Build Summary label is shown whole and clear of its value`, async () => {
    const ui = await openUi('implement', ME);
    const { page } = ui;
    try {
      await page.setViewportSize(viewport);
      await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).click();
      await toSummary(page);
      const rows = await page.evaluate(() => [...document.querySelectorAll('[data-picked-row]')].map((row) => {
        const label = row.querySelector('dt');
        const value = row.querySelector('[data-picked-value]');
        const box = label.getBoundingClientRect();
        return { text: label.textContent.trim(), titled: label.getAttribute('title') === label.textContent.trim(), lines: Math.round(box.height / parseFloat(getComputedStyle(label).lineHeight)), clipped: label.scrollWidth - label.clientWidth, overlap: box.right - value.getBoundingClientRect().left, inView: box.right <= window.innerWidth };
      }));
      assert.ok(rows.length > 3, 'the summary has rows');
      for (const r of rows) {
        assert.ok(r.clipped <= 1, `"${r.text}" is cut off by ${r.clipped}px`);
        assert.ok(r.overlap <= 0, `"${r.text}" runs ${r.overlap}px into its value`);
        assert.ok(r.titled, `"${r.text}" has no full-text hint for a reader whose screen wraps it`);
        assert.ok(r.lines <= 2, `"${r.text}" takes ${r.lines} lines`);
        assert.ok(r.inView, `"${r.text}" runs off the page`);
      }
      assert.ok(rows.some((r) => /^Hold back a share of/.test(r.text)), 'the hold-back row is listed');
    } finally {
      await ui.close();
    }
  });
}
