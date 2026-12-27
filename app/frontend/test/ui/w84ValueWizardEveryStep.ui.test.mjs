// REQ-782-02, REQ-652: on every step of the Calculate value wizard, for every kind of value, the formula bar shows and the step asks a question with an example.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, next, openCard, openWizard, saveFrom } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const KINDS = ['risk_avoided', 'time_saved', 'revenue_uplift', 'cost_cut', 'productivity'];
const factor = { id: 'seasonality', label: 'Seasonal demand', why: 'Outside signals move revenue.', likely_pct: 3, min_pct: -10, max_pct: 10 };

for (const kind of KINDS) {
  test(`W84 ${kind}: every step shows the formula bar and a question with an example`, async () => {
    const plan = { ...PLAN, economic_factors: [factor], drivers: PLAN.drivers.map((d) => ({ ...d, on: d.id === kind })) };
    const { ui, card, page } = await openCard(mountWizard({ planReply: { plan } }));
    try {
      const dialog = await openWizard(page, card);
      const seen = [];
      for (let i = 0; i < 24; i += 1) {
        await dialog.locator('[data-wizard-page]').first().waitFor();
        const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
        if (!['data', 'kinds'].includes(at) && !at.startsWith('scope:')) await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
        seen.push({
          at,
          bar: await dialog.locator('[data-value-formula-bar]').count(),
          boxes: await dialog.locator('[data-formula-box]').count(),
          question: (await dialog.locator('[data-step-question]').first().textContent({ timeout: 3000 }).catch(() => '')).trim(),
          example: (await dialog.locator('[data-step-example]').first().textContent({ timeout: 3000 }).catch(() => '')).trim(),
        });
        if (at === 'terms') break;
        await next(dialog);
      }
      await saveFrom(dialog);
      const pages = seen.map((s) => s.at);
      assert.ok(pages.length >= (kind === 'revenue_uplift' ? 7 : 6), `pages walked: ${pages}`);
      assert.equal(pages[pages.length - 1], 'terms');
      for (const s of seen) console.log(`${kind} ${s.at}: bar ${s.bar} boxes ${s.boxes} question ${JSON.stringify(s.question.slice(0, 40))} example ${JSON.stringify(s.example.slice(0, 20))}`);
      assert.deepEqual(seen.filter((s) => s.bar !== 1 || s.boxes < 3).map((s) => s.at), [], 'steps without the formula bar');
      assert.deepEqual(seen.filter((s) => !s.question || !/^For example: ./.test(s.example)).map((s) => s.at), [], 'steps without a question and an example');
    } finally { await ui.close(); }
  });
}
