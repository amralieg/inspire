// REQ-653 (Amr: "tiny font"): the Value wizard's body text is at least 14 px and its questions 16 px. Renders the real wizard and measures the
// computed font size on every wizard page. Must-fail: the served StepQuestion module is rewritten in the page (explainer text-sm to text-xs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE, REVIEW_RESULTS } from './reviewFixtures.js';
import { mountWizard, openWizard, next } from './valueWizardSupport.mjs';
import { plantInServed } from './mutatedModule.mjs';

test.after(closeBrowser);

async function measure(init) {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: mountWizard(), init });
  const { page } = ui;
  try {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor();
    const dialog = await openWizard(page, list.locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }));
    const sizes = { question: [], explainer: [], example: [], body: [] };
    for (let i = 0; i < 8; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor({ timeout: 15000 });
      const seen = await dialog.evaluate((root) => {
        const px = (el) => parseFloat(getComputedStyle(el).fontSize);
        const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        return {
          question: [...root.querySelectorAll('[data-step-question]')].map(px),
          explainer: [...root.querySelectorAll('[data-step-explainer]')].map(px),
          example: [...root.querySelectorAll('[data-step-example]')].map(px),
          body: [...root.querySelectorAll('[data-wizard-page] *')].filter((el) => own(el) && el.getClientRects().length).map(px),
        };
      });
      for (const k of Object.keys(sizes)) sizes[k].push(...seen[k]);
      if (!(await dialog.getByRole('button', { name: 'Next', exact: true }).count())) break;
      await next(dialog).catch(() => {});
      await page.waitForTimeout(300);
    }
    return sizes;
  } finally { await ui.close(); }
}

const wizardTextOk = (s) => s.question.length > 0 && s.question.every((n) => n >= 16) && s.explainer.every((n) => n >= 14)
  && s.example.every((n) => n >= 14) && s.body.every((n) => n >= 14);
const small = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.filter((n) => n < (k === 'question' ? 16 : 14))]));

test('REQ-653 must-keep: every question is 16 px and all wizard body text at least 14 px', async () => {
  const s = await measure();
  assert.ok(wizardTextOk(s), JSON.stringify(small(s)));
});

test('REQ-653 must-fail: an explainer drawn at text-xs is measured and rejected', async () => {
  let planted;
  const s = await measure(async (page) => { planted = await plantInServed(page, 'src/components/valueWizard/StepQuestion.jsx', 'text-sm', 'text-xs'); });
  assert.ok(planted.n > 0, 'the mutation reached the page');
  assert.ok(!wizardTextOk(s), 'a 12 px explainer must fail the size check');
});
