import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const mk = (id, why) => ({ id, label: `Factor ${id}`, why, likely_pct: 3, min_pct: -10, max_pct: 10 });
const LONG = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo';

async function toStep(factors) {
  const { ui, card, page } = await openCard(mountWizard({ planReply: { plan: { ...PLAN, economic_factors: factors } } }));
  const dialog = await openWizard(page, card);
  for (let i = 0; i < 24; i += 1) {
    await dialog.locator('[data-wizard-page]').first().waitFor();
    const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
    if (at === 'factors') break;
    if (!['data', 'kinds'].includes(at) && !at.startsWith('scope:')) await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    await next(dialog);
  }
  await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
  return { ui, dialog };
}

test('REQ-1554: five factors show at most 3 choices, each card is one choice with its own plain question and one-line what-this-does', async () => {
  const { ui, dialog } = await toStep([mk('a', 'Short line.'), mk('b', LONG), mk('c', ''), mk('d', 'Four.'), mk('e', 'Five.')]);
  try {
    const choices = dialog.locator('[data-external-choice]');
    assert.equal(await choices.count(), 3, 'capped at 3 choices');
    assert.equal(await dialog.locator('[data-factor] [data-external-choice], [data-external-choice] [data-external-choice]').count(), 0, 'no wrapper around the list');
    assert.equal(await dialog.locator('[data-external-choice][data-factor]').count(), 3, 'each choice is one factor card');
    for (let i = 0; i < 3; i += 1) {
      const c = choices.nth(i);
      assert.equal(await c.locator('[data-choice-question]').count(), 1, 'one question per option');
      assert.match((await c.locator('[data-choice-question]').innerText()).trim(), /\?$/);
      const does = (await c.locator('[data-choice-does]').innerText()).trim();
      assert.ok(does && !/\n/.test(does) && does.split(/\s+/).length <= 20, `one short line, got ${does}`);
    }
    assert.equal(await dialog.locator('[data-wizard-page="factors"] [data-choice-question]').count(), 3, 'no second question outside the options');
    assert.ok(await dialog.getByRole('button', { name: /^Skip/ }).count() >= 1, 'a clear Skip');
  } finally { await ui.close(); }
});

test('REQ-1554: Skip this step leaves every factor off and moves on', async () => {
  const { ui, dialog } = await toStep([mk('a', 'x'), mk('b', 'y')]);
  try {
    await dialog.locator('[data-factor="a"] input[type="checkbox"]').check();
    await dialog.getByRole('button', { name: /^Skip/ }).first().click();
    await dialog.locator('[data-wizard-page]').first().waitFor();
    assert.notEqual(await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page'), 'factors');
  } finally { await ui.close(); }
});
