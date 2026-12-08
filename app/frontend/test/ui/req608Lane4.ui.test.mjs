// REQ-608 lane 4: the Implement wizard passes the ui-flow-review probe on every step (B5 option cards with icons, I2 24 px targets, I4 names, I1 contrast).
// The per-finding assertions live in req608S4, c22Ui4b and c22S4d; this is the lane-wide acceptance walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi, goToStep } from './uiSupport.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };

test('wizard implement#1-16: every step has no plain 2-6 option group, no target under 24 px, no unnamed control, readable text', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    const seen = [];
    for (let i = 0; i < 8; i++) {
      const label = (await page.locator('[data-wizard-header] ol li[aria-current="step"]').first().textContent().catch(() => '')) || `step ${i}`;
      const p = await probe(page);
      seen.push(label);
      const heights = p.plainChoices.length ? await page.evaluate(() => [...document.querySelectorAll('[role=radio], input[type=radio]')].map((o) => { const b = o.closest('label') || o; return `${(b.innerText || '').trim().slice(0, 25)}=${Math.round(b.getBoundingClientRect().height)}`; })) : [];
      assert.deepEqual([p.plainChoices, p.smallTargets, p.unnamed, p.lowContrast], [[], [], [], []], `${label} ${heights.join('; ')}`);
      const nextBtn = page.getByRole('button', { name: 'Next', exact: true });
      if (!(await nextBtn.count()) || (await nextBtn.isDisabled())) break;
      await nextBtn.click();
      await page.waitForTimeout(300);
    }
    assert.ok(seen.length >= 5, `walked ${seen.join(' > ')}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
