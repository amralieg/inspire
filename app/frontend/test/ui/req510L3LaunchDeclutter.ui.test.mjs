// REQ-510 L3 (declutter after REQ-508): the new-run form (Launch) says less above the fold, keeps one main action (Get Started) and moves
// its extras into one More menu (briefs/req510_spec.md section 2.5). Fail-pre (a037bfdfb): 165 body words and 11 controls above the fold;
// the Discovery Overview list of past runs (a copy of the Start list) is the first thing on the page; the privacy note is an inline
// disclosure; there is no More menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { describe, itemsOf, screenFacts, shownOutsideMenus } from './req510Declutter.mjs';

test.after(closeBrowser);

async function openLaunch() {
  const ui = await openUi('launch');
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator('h1').first().waitFor({ timeout: 20000 });
  await ui.page.getByRole('button', { name: 'Start run', exact: true }).waitFor({ timeout: 20000 });
  await ui.page.waitForTimeout(1500);
  return ui;
}

test('Launch: at most 60 words and 12 controls above the fold, and no more than one primary button', async () => {
  const ui = await openLaunch();
  const { page } = ui;
  try {
    const f = await screenFacts(page);
    assert.ok(f.bodyWords <= 60, `Launch body words ${f.bodyWords} > 60 (${describe(f)})`);
    // 9 + 1: REQ-521 added the "Show tables I can't read yet" checkbox (runs#7) to the picker, which is open by default (owner ask, newest).
    // 12: runs#8 turned the one More menu into two visible header buttons (+1), and the Show-tables checkbox keeps its place.
    assert.ok(f.controls.length <= 12, `Launch controls above the fold ${f.controls.length} > 12 (${describe(f)})`);
    assert.ok(f.primaries.length <= 1, `at most one primary (${describe(f)})`);
    if (f.primaries.length) assert.deepEqual(f.primaries, ['Start run'], 'the one primary is Start run');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Launch: "Recent runs" and "How go/inspire keeps your data private" are visible header buttons (runs#8), not on the form', async () => {
  const ui = await openLaunch();
  const { page } = ui;
  try {
    for (const want of ['Recent runs', 'How go/inspire keeps your data private']) assert.ok(await page.getByRole('button', { name: want }).isVisible(), `"${want}" is a visible button`);
    assert.equal(await shownOutsideMenus(page.getByRole('region', { name: 'Discovery Overview' })), 0, 'the past-runs overview is not on the form');
    assert.equal(await shownOutsideMenus(page.getByText('How go/inspire checks your data and keeps it private')), 0, 'the privacy note is not inline');
  } finally {
    await ui.close();
  }
});

test('Launch: the Recent runs button opens the run overview with its list; the privacy button shows the note (one click each)', async () => {
  const ui = await openLaunch();
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Recent runs' }).click();
    const overview = page.getByRole('region', { name: /Recent runs|Discovery Overview/ });
    await overview.waitFor({ timeout: 10000 });
    assert.equal(await overview.locator('[aria-expanded="false"]').count(), 0, 'the overview opens expanded, so its runs show');
    await page.getByRole('button', { name: 'How go/inspire keeps your data private' }).click();
    await page.getByText(/private/i).filter({ hasNot: page.getByRole('menuitem') }).first().waitFor({ timeout: 10000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
