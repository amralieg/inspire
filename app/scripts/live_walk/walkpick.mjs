// Pure page helpers shared by the live walks (no playwright import, so a fixture test can drive them).
// Use-case row checkboxes are labelled "Select <title>"; the Results header checkbox is "Select all" and is not a use case.
export const UC_SELECT = /^Select (?!all$)/;
// REQ-C87-W03-PICK: --unreadable names tables the signed-in identity cannot read; the Data step renders no checkbox for them, so a walk lists them but never ticks them.
export const tablesToTick = (tables, unreadable = '') => {
  const skip = String(unreadable || '').split(',').filter(Boolean);
  return tables.filter((t) => !skip.some((u) => t === u || t.split('.').pop() === u));
};
// Tick each readable table (DOM-click fallback when the sticky banner covers a row) and verify the tick; every unreadable table must show no checkbox.
export async function tickTables(page, tables, unreadable = '') {
  for (const t of tablesToTick(tables, unreadable)) {
    const cb = page.getByRole('checkbox', { name: t, exact: true });
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await page.waitForTimeout(500); });
    if (!(await cb.isChecked())) throw new Error(`table not ticked: ${t}`);
  }
  for (const t of tables.filter((x) => !tablesToTick([x], unreadable).length)) {
    if (await page.getByRole('checkbox', { name: t, exact: true }).count()) throw new Error(`unreadable table has a checkbox: ${t}`);
  }
}

// --vp <name>: the viewport of a walk's main cell (default desktop); unknown names throw instead of falling back silently.
export function viewportArg(a, known, def = 'desktop') {
  const v = a.vp === undefined ? def : a.vp;
  if (!Object.hasOwn(known, v)) throw new Error(`unknown --vp ${v}; one of ${Object.keys(known).join(', ')}`);
  return v;
}
