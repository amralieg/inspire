// No imports: the fixture test loads this without Playwright installed beside walklib.
// Opens Build MVP of one use case: with a title, select that use case first (its detail pane then owns the Build MVP button); without, the first one on the page.
export async function openBuildMvp(page, uc) {
  if (uc) { await page.getByText(uc, { exact: true }).first().click({ timeout: 60000 }); await page.waitForTimeout(1500); }
  await page.getByRole('button', { name: /Build MVP/ }).first().click({ timeout: 60000 });
}
