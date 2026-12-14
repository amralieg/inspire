// No playwright import: the dry-run test loads this file alone.
// Wizard Review step: which planned runs get launched. --plan merge merges the runs into one; --plan first keeps only run 1 (the others are deferred); default keeps every planned run ticked (C77-WALK-PLAN-ONE-RUN).
export async function choosePlanRuns(page, plan) {
  const boxes = page.getByRole('checkbox', { name: /^Run / });
  if (plan === 'merge') { for (let k = 0; k < 5; k++) { const m = page.getByRole('button', { name: /^Merge into / }); if (!(await m.count())) break; await m.first().click(); await page.waitForTimeout(1500); } }
  else if (plan === 'first') { await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await boxes.first().check(); }
  else await page.getByRole('button', { name: 'Select all', exact: true }).click();
  const ticked = await boxes.evaluateAll((l) => l.filter((x) => x.checked).length);
  return { ticked, planned: await boxes.count() };
}
