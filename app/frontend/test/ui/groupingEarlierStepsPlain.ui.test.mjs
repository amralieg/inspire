// REQ-266 (REQ-193 reopen): no step before Data groups of a one-model use case shows the refusal wording at any moment while the wizard is walked there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPING_INSTRUCTION as INSTRUCTION, GROUPING_PROFILE as PROFILE, HARNESS_USE_CASE, OWNER, } from './implementFixtures.js';
import { closeBrowser, nextUntil, profileAt, onStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { userName: OWNER, displayName: 'Owner' };
const WHOLE = 'Inspire fits one model across all of main.sales.orders for Segmentation, so the whole data is one group.';
const ONE_MODEL_PROFILE = { ...PROFILE, one_model: true, qualifies: false, recommended: [], recommended_by: '', columns: [], group_column: null,
  group_list: [], group_sizes: [], group_count: 0, suggested_groups: [], example: null, reason: WHOLE };
const BANNED = ['is refused', 'nothing else to pick', 'refused when the use case is built', 'one registered model per group'];

test('REQ-266: every step on the way to Data groups is free of the refusal wording, and the walk saw more than one step (must-exclude)', async () => {
  const useCase = { ...HARNESS_USE_CASE, analytics_technique: 'Segmentation', genie_instruction: INSTRUCTION };
  const ui = await openUi('wizard', { me: ME, useCase }, '', { init: profileAt([], ONE_MODEL_PROFILE) });
  const { page } = ui;
  try {
    await page.evaluate((banned) => {
      window.__steps = new Set();
      window.__hits = [];
      const look = () => {
        const step = document.querySelector('[aria-current="step"]')?.innerText || '';
        window.__steps.add(step);
        const text = document.body.innerText;
        for (const phrase of banned) if (text.includes(phrase)) window.__hits.push(`${step}: ${phrase}`);
      };
      new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
      look();
    }, BANNED);
    await nextUntil(page, 'Data groups');
    await onStep(page, 'Data groups');
    const seen = await page.evaluate(() => ({ steps: [...window.__steps].filter(Boolean), hits: window.__hits }));
    assert.ok(seen.steps.length >= 2, `the walk passed through earlier steps: ${seen.steps.join(' | ')}`);
    assert.deepEqual(seen.hits, [], 'no earlier step or Data groups showed the refusal wording');
  } finally {
    await page.close?.();
  }
});
