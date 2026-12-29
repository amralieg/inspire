// REQ-273: a failed MVP card offers a way back into the wizard with the last choices, without uninstalling.
// A published, working MVP keeps its card (must-keep).
import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built, builtSpec } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';

const CHANGE = 'Change choices and build again';

test.after(closeBrowser);

test('REQ-273: an MVP whose publish failed offers Change choices and build again on its card, beside Uninstall this use case, and opens the wizard', async () => {
  const failed = built({ spec_version: 2, status: 'failed', status_message: 'App not published: Inspire tried 2 times and could not build it' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed, built()] });
  const { page } = ui;
  try {
    const change = page.getByRole('button', { name: CHANGE, exact: true });
    await change.waitFor();
    assert.equal(await page.getByRole('button', { name: 'Uninstall this use case', exact: true }).count(), 1, 'Uninstall this use case stays for a built MVP');
    await change.click();
    await page.getByRole('dialog', { name: /^Start Use Case MVP with Genie/ }).waitFor({ timeout: 15000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-273 must-keep: a published, working MVP keeps its card with no Change choices button', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Uninstall this use case', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: CHANGE, exact: true }).count(), 0, 'a published MVP has no second route into the wizard');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('RC11K5-K24b-03: a failed MVP shows one Try again and one Change choices path (the header one), never both a header and a card button', async () => {
  const failed = built({ spec_version: 2, status: 'failed', status_message: 'The build ran into an error' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed, built()] });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: CHANGE, exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /^Change choices/ }).count(), 1, 'one change-choices path');
    assert.ok(await page.getByRole('button', { name: 'Try again', exact: true }).count() <= 1, 'at most one Try again');
  } finally {
    await ui.close();
  }
});

test('REQ-273: a stopped MVP also offers Change choices and build again, and it opens the wizard', async () => {
  const stopped = built({ spec_version: 2, status: 'stopped', status_message: 'The build was stopped' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [stopped, built()] });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: CHANGE, exact: true }).click();
    await page.getByRole('dialog', { name: /^Start Use Case MVP with Genie/ }).waitFor({ timeout: 15000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const lastChoices = async (outputs) => {
  const spec = builtSpec();
  Object.assign(spec.outputs, outputs);
  const failed = built({ spec_version: 2, status: 'failed', status_message: 'The build ran into an error', spec_json: JSON.stringify(spec) });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed, built()] });
  try {
    await ui.page.getByRole('button', { name: CHANGE, exact: true }).click();
    const dialog = ui.page.getByRole('dialog', { name: /^Start Use Case MVP with Genie/ });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByText('How will people use this use case?').waitFor();
    const boxes = await dialog.getByRole('checkbox').evaluateAll((els) => els.map((e) => (e.checked ?? e.getAttribute('aria-checked')) === true || e.getAttribute('aria-checked') === 'true'));
    assert.deepEqual(ui.pageErrors, []);
    return boxes;
  } finally {
    await ui.close();
  }
};

test('REQ-273: Change choices opens the wizard with the failed build\u2019s last choices, not the defaults', async () => {
  const off = await lastChoices({ dashboard: false, alert: false });
  const on = await lastChoices({ dashboard: true, alert: true });
  assert.deepEqual(off.slice(0, 2), [false, false]);
  assert.deepEqual(on.slice(0, 2), [true, true]);
});
