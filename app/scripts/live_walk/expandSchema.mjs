// REQ-070 R04 (walk070j): open a schema row in the wizard's catalog tree. The Expand button's name is `Expand <catalog>.<schema>` (CatalogGrid.jsx aria-label).
// walk070i: the fixture schema had been dropped, so no button existed and the old regex click waited out its 20 s timeout; fail at once and say why.
export async function expandSchema(page, cat, sch, timeout = 30000) {
  const btn = page.getByRole('button', { name: `Expand ${cat}.${sch}`, exact: true });
  await btn.waitFor({ timeout }).catch(() => { throw new Error(`schema not in the catalog tree: ${cat}.${sch} (dropped, or the App SP cannot see it)`); });
  await btn.scrollIntoViewIfNeeded(); await btn.click();
}
