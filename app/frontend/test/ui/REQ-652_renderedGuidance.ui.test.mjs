import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-652: every rendered value wizard page shows a question, an explainer and an example, and a date column is never shown raw or without a question beside it', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    const seen = [];
    for (let i = 0; i < 24; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor();
      const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
      if (!['data', 'kinds'].includes(at) && !at.startsWith('scope:')) await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      const text = (sel) => dialog.locator(sel).first().textContent({ timeout: 3000 }).then((s) => s.trim(), () => '');
      const body = await dialog.innerText();
      seen.push({ at, question: await text('[data-step-question]'), explainer: await text('[data-step-explainer]'), example: await text('[data-step-example]'),
        rawDate: /(created|shipped)_at/.test(body), showsDate: /created at/i.test(body) });
      if (at === 'terms') break;
      await next(dialog);
    }
    assert.ok(seen.length >= 6, `pages walked: ${seen.map((s) => s.at)}`);
    assert.deepEqual(seen.filter((s) => !s.question).map((s) => s.at), [], 'pages without a question');
    assert.deepEqual(seen.filter((s) => !s.explainer).map((s) => s.at), [], 'pages without an explainer');
    assert.deepEqual(seen.filter((s) => !/^For example: ./.test(s.example)).map((s) => s.at), [], 'pages without an example');
    assert.deepEqual(seen.filter((s) => s.rawDate).map((s) => s.at), [], 'pages that show a raw column name');
    const dated = seen.filter((s) => s.showsDate);
    assert.ok(dated.length > 0, 'the date column is shown somewhere');
    assert.deepEqual(dated.filter((s) => !s.question || !s.explainer).map((s) => s.at), [], 'a date column shown without guidance');
  } finally { await ui.close(); }
});
