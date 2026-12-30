// REQ-457a: the first wizard step asks "How should I build the App?": Standard MVP build settings (default, highlighted, Recommended, steps What, Look, Build)
// or Advanced MVP build settings (the current steps). Standard is the default with the highlighted primary button to proceed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, onStep, openUi, stepsAre } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const nextButton = (page) => page.getByRole('button', { name: 'Next', exact: true });

test('REQ-457a: with no saved choice the question is "How should I build the App?", Standard is checked and Recommended, Next is primary, steps are How to build, What, Look, Build', async () => {
  const ui = await openUi('wizard', ME, '', { build: null });
  const { page, pageErrors } = ui;
  try {
    await page.getByRole('heading', { name: 'How should I build the App?', exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-build-choice="standard"] input').isChecked(), true, 'Standard is the default');
    assert.equal(await page.locator('[data-build-choice="advanced"] input').isChecked(), false);
    assert.equal(await page.locator('[data-build-choice="standard"] [data-recommended]').count(), 1, 'Recommended sits on Standard');
    assert.match(await page.locator('[data-build-choice="standard"]').innerText(), /Standard MVP build settings/);
    assert.match(await page.locator('[data-build-choice="advanced"]').innerText(), /Advanced MVP build settings/);
    assert.match(await nextButton(page).getAttribute('class'), /bg-primary-solid/, 'the proceed button is highlighted');
    await stepsAre(page, ['1. How to build', '2. What', '3. Look', '4. Build']);
    assert.deepEqual(pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-457a (must-keep): choosing Advanced keeps the current detailed steps after How to build', async () => {
  const ui = await openUi('wizard', ME, '', { build: 'advanced' });
  const { page } = ui;
  try {
    await onStep(page, 'What to deliver');
    const labels = await page.locator('[data-wizard-header] ol li').allTextContents();
    assert.match(labels[0], /How to build/);
    assert.ok(labels.length > 4, `Advanced has more than the three Standard steps: ${labels.join(' | ')}`);
  } finally { await ui.close(); }
});
