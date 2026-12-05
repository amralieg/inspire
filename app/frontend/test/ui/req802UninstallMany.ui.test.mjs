// REQ-802: tick several use cases and "Uninstall N Apps": enabled for built ones only, one confirm with the count and the sharers,
// then one progress row each; a failure does not stop the rest and its row gets Try again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

async function open(calls, failFirst) {
  const mount = (app) => {
    mountReview(app);
    app.post('/api/inspire/implement/uninstall-plan', (req, res) => res.json({
      items: req.body.use_case_ids.map((id) => ({ use_case_id: id, built: id !== 'N01-U03' })),
      shared: [{ session_id: '42', use_case_id: 'N01-U04', name: 'Shared with the App' }],
    }));
    app.post('/api/inspire/implement/uninstall-one', (req, res) => {
      const id = req.body.use_case_id;
      calls.push(id);
      if (id === 'N01-U02' && calls.filter((c) => c === id).length === 1 && failFirst) return res.status(500).json({ error: 'The job could not be queued' });
      return res.json({ session_id: req.body.session_id, use_case_id: id, spec_version: 2 });
    });
  };
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: SCORED, history: [built(), built({ use_case_id: 'N01-U02' })] }, '', { mount });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  return { ui, page: ui.page, row: (no) => list.locator(`[data-use-case-row][data-use-case-no="${no}"]`) };
}

test('Uninstall N Apps counts the built ones, confirms once with the sharers, shows each row, and Try again fixes the failed one', async () => {
  const calls = [];
  const r = await open(calls, true);
  try {
    for (const no of ['N01-U01', 'N01-U02', 'N01-U03']) await r.row(no).getByRole('checkbox').first().check();
    const bar = r.page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    const button = bar.getByRole('button', { name: 'Uninstall 2 Apps' });
    await button.waitFor({ timeout: 10000 });
    await button.click();
    const dialog = r.page.getByRole('dialog', { name: 'Uninstall 2 Apps' });
    await dialog.getByRole('button', { name: 'Uninstall 2 Apps' }).waitFor({ timeout: 10000 });
    assert.match(await dialog.locator('[data-uninstall-shared]').innerText(), /Shared with the App/);
    assert.equal(await dialog.locator('[data-uninstall-row]').count(), 3);
    assert.deepEqual(calls, [], 'nothing runs before the confirm');
    await dialog.getByRole('button', { name: 'Uninstall 2 Apps' }).click();
    await dialog.locator('[data-uninstall-row="N01-U02"][data-state="failed"]').waitFor({ timeout: 10000 });
    for (const id of ['N01-U01', 'N01-U04']) await dialog.locator(`[data-uninstall-row="${id}"][data-state="done"]`).waitFor({ timeout: 10000 });
    assert.match(await dialog.innerText(), /The job could not be queued/);
    await dialog.getByRole('button', { name: 'Try again' }).click();
    await dialog.locator('[data-uninstall-row="N01-U02"][data-state="done"]').waitFor({ timeout: 10000 });
    assert.deepEqual([...new Set(calls)].sort(), ['N01-U01', 'N01-U02', 'N01-U04']);
    assert.deepEqual(r.ui.pageErrors.filter((e) => !/status of 500/.test(String(e))), []); // the one planted failure is the only error
  } finally { await r.ui.close(); }
});

test('the button is absent when no ticked use case is built', async () => {
  const r = await open([], false);
  try {
    await r.row('N01-U03').getByRole('checkbox').first().check();
    const bar = r.page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    await bar.waitFor({ timeout: 10000 });
    assert.equal(await bar.getByRole('button', { name: /^Uninstall/ }).count(), 0);
  } finally { await r.ui.close(); }
});
