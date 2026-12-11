import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPING_INSTRUCTION, GROUPING_PROFILE, HARNESS_USE_CASE, OWNER } from './implementFixtures.js';
import { closeBrowser, goToStep, openUi, profileAt, setDark, POLICIED_SOURCE } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: OWNER, displayName: 'Owner' }, policies: POLICIED_SOURCE };
const withData = { ...ME, useCase: { ...HARNESS_USE_CASE, genie_instruction: GROUPING_INSTRUCTION } };
const WITH_PROFILE = { init: profileAt([], GROUPING_PROFILE) };
const folded = (page, label) => page.locator(`[data-fold-line="${label}"]`).count();

for (const [width, height] of [[390, 844], [1440, 900]]) {
  for (const dark of [false, true]) {
    test(`INS-AMR-02: build wizard schedule control (${width}x${height}, ${dark ? 'dark' : 'light'})`, async () => {
      const { page } = await openUi('wizard', withData, '', WITH_PROFILE);
      try {
        await page.setViewportSize({ width, height });
        await setDark(page, dark);
        await goToStep(page, 'First run');
        if (await folded(page, 'Keep it fresh')) await page.getByRole('button', { name: 'Change Keep it fresh', exact: true }).click();
        const daily = page.locator('[data-option-card="daily"]');
        assert.equal(await daily.getAttribute('aria-checked'), 'true', 'prefilled with the daily option');
        assert.match(await daily.innerText(), /^Daily/, 'the default is the daily option (06:00 UTC)');
        const off = page.locator('[data-option-card="off"]');
        assert.equal((await off.innerText()).trim(), 'Run once now', 'the other choice gives no schedule');
        assert.ok(await daily.isVisible() && await off.isVisible(), 'both choices are visible at this size');
        await off.click();
        assert.equal(await off.getAttribute('aria-checked'), 'true', 'the no-schedule choice can be picked');
      } finally {
        await page.close();
      }
    });
  }
}
