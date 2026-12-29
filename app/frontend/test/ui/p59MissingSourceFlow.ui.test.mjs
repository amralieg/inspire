import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, idle, onStep, openUi, profileAt, until } from './uiSupport.mjs';
import { GROUPING_INSTRUCTION, GROUPING_PROFILE, HARNESS_USE_CASE, OWNER } from './implementFixtures.js';

test.after(closeBrowser);

const gone = (table) => `[TABLE_OR_VIEW_NOT_FOUND] The table or view ${table} cannot be found. Verify the spelling. SQLSTATE: 42P01`;
const PRIMARY = 'main.s.orders';
const OTHER = 'main.s.returns';
const BUILD = 'All Good, Build it Now';
const mount = (app) => {
  app.post('/api/inspire/implement/swaps', (req, res) => {
    const copy = req.query?.part === 'copy';
    res.json({ table: req.body?.table, swaps: copy ? [] : [{ table: 'main.s.orders_v2', matched: 4, total: 4 }, { table: OTHER, matched: 4, total: 4 }], unusable: [], busy: [] });
  });
};

test('REQ-240: picking a table that is already a source is refused, and picking a new table enables Build it Now', async () => {
  const ui = await openUi('wizard', {
    me: { userName: OWNER, displayName: 'Owner' },
    useCase: { ...HARNESS_USE_CASE, genie_instruction: GROUPING_INSTRUCTION },
    probeErrors: { '`main`.`s`.`orders`': gone('`main`.`s`.`orders`') },
  }, '', { mount, init: async (page) => { await page.setViewportSize({ width: 1280, height: 900 }); await profileAt([], GROUPING_PROFILE)(page); } });
  const { page, made } = ui;
  try {
    await goToStep(page, 'Data');
    await goToStep(page, 'Review & build');
    await idle(page);
    const build = page.getByRole('button', { name: BUILD, exact: true });
    await page.locator('[data-pick-replacement]').waitFor({ timeout: 20000 });
    assert.equal(await build.isDisabled(), true, 'Build is blocked while the table is missing');

    await page.locator('[data-pick-replacement]').click();
    await onStep(page, 'Data');
    const select = page.getByLabel(`Table to use for ${PRIMARY}`, { exact: true });
    await select.waitFor({ timeout: 15000 });
    const offered = await select.locator('option:not([disabled])').evaluateAll((os) => os.map((o) => o.value));
    assert.ok(offered.includes(OTHER), `the duplicate is offered so the refusal can be seen: ${offered}`);
    await select.selectOption(OTHER);
    await page.getByText(`${OTHER} is already a source table, so it cannot replace ${PRIMARY}.`, { exact: true }).waitFor({ timeout: 5000 });
    assert.equal(await select.inputValue(), PRIMARY, 'the refused pick left the source list unchanged');

    const replacement = offered.find((v) => v && v !== PRIMARY && v !== OTHER);
    assert.ok(replacement, `a new replacement is offered: ${offered}`);
    const probes = () => made.sqlCalls.filter((c) => /LIMIT 0$/.test(String(c.sql)));
    const before = probes().length;
    await select.selectOption(replacement);
    await page.getByRole('button', { name: 'Back to Summary', exact: true }).click();
    await idle(page);
    await until(async () => probes().length > before, 'the preview probes the replacement', 20000);
    await until(async () => !(await build.isDisabled()), 'Build it Now is enabled after the pick', 20000);
  } finally {
    await ui.close();
  }
});
