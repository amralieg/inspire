// D-c20-01 rework: the folds MOVE the Ramp and cost, Credit, Confidence and Market data sections to the Value story; each renders exactly once and no earlier page holds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const MOVED = /^(economics|macro):/;

test('D-c20-01: no page before the Value story holds Ramp and cost or Market data; on the story each section shows once', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    const before = [];
    for (let i = 0; i < 24; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor({ timeout: 15000 });
      const here = await dialog.locator('[data-wizard-page]').evaluateAll((n) => n.map((x) => x.getAttribute('data-wizard-page')));
      if (here.includes('story:draft')) break;
      before.push(...here);
      await next(dialog);
      await dialog.page().waitForFunction((p) => document.querySelector('[role=dialog] [data-wizard-page]')?.getAttribute('data-wizard-page') !== p, here[0], { timeout: 15000 }).catch(() => {});
    }
    assert.deepEqual(before.filter((m) => MOVED.test(m)), []);
    await goTo(dialog, 'story:draft');
    await dialog.locator('[data-story-fold]').evaluateAll((all) => all.forEach((d) => { d.open = true; }));
    await dialog.locator('[data-wizard-page="economics:cost"]').waitFor();
    const count = (sel) => dialog.locator(sel).count();
    assert.equal(await count('[data-wizard-page="economics:ramp"]'), 1);
    assert.equal(await count('[data-wizard-page="economics:cost"]'), 1);
    assert.equal(await count('[role="radiogroup"][aria-label="How confident are you in this value?"]'), 1);
    assert.equal(await count('[data-ramp-years]'), 1);
    assert.equal(await count('[data-story-fold="credit"] [data-param-unit], [data-story-fold="credit"] input'), await count('[data-story-fold="credit"] input, [data-story-fold="credit"] [data-param-unit]'));
    assert.equal(await count('[data-story-fold="market-data"]'), 1);
    assert.deepEqual(ui.pageErrors.filter((e) => !/404/.test(e)), []);
  } finally { await ui.close(); }
});
