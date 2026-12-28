// REQ-1554 (Amr 20 Dec): "External factor step in value is confuising, am confused what to do with the market place, extenral data, the options are confusing".
// Ledger acceptance: the External factors step (the "Market and public data" step of the Calculate value wizard) shows one plain question per option,
// each with a one-line "what this does" and a clear skip, and at most 3 choices.
// Contract for the redesign (behaviour, not pixels): every option on the step is an element [data-external-choice]; it holds one question
// ([data-choice-question], ends with "?") and one line [data-choice-does] of at most 20 words with no line break; the step has a button named "Skip" (or
// "Skip this step"); and a term such as Marketplace, Delta table or public data sources appears only inside a choice that explains it.
// Fails on origin/dev: the step shows a factor slider list and the links "Use public data", "See the public data sources", "Keep my own estimates",
// with no [data-external-choice], no "what this does" line, and no Skip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const factor = { id: 'seasonality', label: 'Seasonal demand', why: 'Outside signals move revenue.', likely_pct: 3, min_pct: -10, max_pct: 10 };
const JARGON = /marketplace|delta table|public data sources?|macro|series|indicator/i;

async function toExternalStep() {
  const plan = { ...PLAN, economic_factors: [factor] };
  const { ui, card, page } = await openCard(mountWizard({ planReply: { plan } }));
  const dialog = await openWizard(page, card);
  for (let i = 0; i < 24; i += 1) {
    await dialog.locator('[data-wizard-page]').first().waitFor();
    const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
    if (at === 'factors' || at === 'market' || at.startsWith('macro:')) break;
    if (!['data', 'kinds'].includes(at) && !at.startsWith('scope:')) await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    await next(dialog);
  }
  await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
  return { ui, dialog };
}

test('REQ-1554: the External factors step has at most 3 choices, each a plain question with a one-line what-this-does', async () => {
  const { ui, dialog } = await toExternalStep();
  try {
    const choices = dialog.locator('[data-external-choice]');
    const count = await choices.count();
    assert.ok(count >= 1 && count <= 3, `the step shows 1 to 3 choices, found ${count}`);
    for (let i = 0; i < count; i += 1) {
      const c = choices.nth(i);
      const q = (await c.locator('[data-choice-question]').first().innerText()).trim();
      assert.match(q, /\?$/, `choice ${i + 1} asks a plain question, got ${JSON.stringify(q)}`);
      const does = (await c.locator('[data-choice-does]').first().innerText()).trim();
      assert.ok(does && !/\n/.test(does), `choice ${i + 1} has a one-line "what this does"`);
      assert.ok(does.split(/\s+/).length <= 20, `choice ${i + 1}: "what this does" is at most 20 words`);
    }
  } finally { await ui.close(); }
});

test('REQ-1554: the External factors step has a clear skip and no unexplained option names', async () => {
  const { ui, dialog } = await toExternalStep();
  try {
    assert.equal(await dialog.getByRole('button', { name: /^Skip/ }).count() >= 1, true, 'a button named Skip');
    const outside = await dialog.evaluate((d, src) => {
      const pg = d.querySelector('[data-wizard-page]'); const q = d.querySelector('[data-step-question]');
      let el = q || pg;
      while (el && el.parentElement && !(el.contains(pg) && (!q || el.contains(q)))) el = el.parentElement;
      const body = (el || d).cloneNode(true);
      body.querySelectorAll('[data-external-choice]').forEach((n) => n.remove());
      return new RegExp(src, 'i').exec(body.innerText)?.[0] || '';
    }, JARGON.source);
    assert.equal(outside, '', 'option names such as Marketplace or public data sources appear only inside a choice that explains them');
  } finally { await ui.close(); }
});
