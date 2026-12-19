import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GROUPING_INSTRUCTION, GROUPING_PROFILE, HARNESS_USE_CASE, OWNER } from './implementFixtures.js';
import { closeBrowser, goToStep, openFolded, openUi, profileAt } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-391: a new build pre-selects Classic UI, and the Agentic choice no longer says (default).
const SHOTS = mkdtempSync(join(tmpdir(), 'inspire-experience-')); // per run: a fixed /tmp folder may belong to another user (EACCES)
const ME = { me: { userName: OWNER, displayName: 'Owner' } };
const withData = { ...ME, useCase: { ...HARNESS_USE_CASE, genie_instruction: GROUPING_INSTRUCTION } };
const WITH_PROFILE = { init: profileAt([], GROUPING_PROFILE) };

test('REQ-391: a new build pre-selects Classic UI in How people start in the App, and only Classic UI says (default)', async () => {
  const ui = await openUi('wizard', withData, '', WITH_PROFILE);
  const { page } = ui;
  try {
    await goToStep(page, 'Who uses the App');
    // REQ-418: the who-sees-which-rows fold is not in the default flow any more, so the experience fold is opened by name, not by counting Next.
    await openFolded(page, 'How people start in the App');
    const group = page.locator('[data-choice="app-experience"]');
    await group.getByText('How people start in the App', { exact: true }).waitFor();
    const checked = await group.locator('input[type="radio"]:checked').inputValue();
    assert.equal(checked, 'ui', 'a new build starts classic');
    const labels = await group.locator('label > span > span.font-medium').allInnerTexts();
    assert.deepEqual(labels, ['Agentic', 'Classic UI (default)', 'Both'], 'the default is named once, on Classic UI');
    for (const [width, height] of [[1440, 900], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      mkdirSync(SHOTS, { recursive: true });
      await group.screenshot({ path: `${SHOTS}/req391-experience-${width}x${height}.png` });
    }
  } finally {
    await page.close();
  }
});

// REQ-429: a Change button that renders late (slow machine, parallel suites) still opens its fold; an already-open fold is left alone.
function fakePage(appearsAfterMs) {
  const born = Date.now();
  const state = { clicks: 0 };
  const button = {
    count: async () => (Date.now() - born >= appearsAfterMs ? 1 : 0),
    waitFor: async ({ timeout }) => {
      while (Date.now() - born < appearsAfterMs) {
        if (Date.now() - born > timeout) throw new Error('timeout');
        await new Promise((r) => setTimeout(r, 10));
      }
    },
    click: async () => { state.clicks += 1; },
  };
  return { page: { getByRole: () => button }, state };
}

test('REQ-429: openFolded clicks a Change button that appears late, and returns when the fold is already open', async () => {
  const late = fakePage(300);
  await openFolded(late.page, 'How people start in the App');
  assert.equal(late.state.clicks, 1, 'the late button is clicked');
  const open = fakePage(1e9);
  await openFolded(open.page, 'How people start in the App', 100);
  assert.equal(open.state.clicks, 0, 'an open fold has no button and is left alone');
});
