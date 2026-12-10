// DOM-reading helpers of runs_walk.mjs, kept free of top-level side effects so runs_helpers_test.mjs can run them offline (b255, RUN-2/3/4 harness fixes).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const LOADING = /Reading its assets/i;

// RUN-2: the delete dialog shows "Reading its assets..." while the assets call is in flight; read its text only after that note is gone.
export async function readDeleteDialog(dlg, { timeout = 15000, step = 200 } = {}) {
  const end = Date.now() + timeout;
  let txt = await dlg.innerText();
  while (LOADING.test(txt) && Date.now() < end) { await sleep(step); txt = await dlg.innerText(); }
  return txt;
}

// RUN-3 cascade: whatever state RUN-2 left, no delete dialog may stay open. Returns true when one had to be closed.
export async function closeDeleteDialog(page) {
  const dlg = page.locator('[data-run-delete], [role=dialog]').filter({ hasText: /not removed/i }).first();
  if (!(await dlg.isVisible().catch(() => false))) return false;
  const keep = dlg.getByRole('button', { name: /^(Cancel|Keep it)$/ });
  if (await keep.count().catch(() => 0)) await keep.first().click().catch(() => {}); else await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  if (await dlg.isVisible().catch(() => false)) await page.keyboard.press('Escape');
  return true;
}

// RUN-4: split the Running rows into this walk's own fixtures and everyone else's. ownIds = plan ids this walk created or was given.
export function splitRunning(rowIds, ownIds = []) {
  const own = new Set(ownIds.filter(Boolean));
  const mine = rowIds.filter((i) => own.has(i));
  return { total: rowIds.length, own: mine.length, other: rowIds.length - mine.length, ownKnown: own.size > 0 };
}

// b265: RUN-2 archives the --run fixture; a throw before its Restore click left it archived, and every later walk then lost the row.
// Restore through the product's own endpoint (owner-checked, so only our own fixture); never throws.
export async function restoreRun(request, app, q, planId) {
  try {
    const r = await request.post(`${app}/api/inspire/runplans/restore`, { data: { inspire_database: q.inspire_database, warehouse_id: q.warehouse_id, planId } });
    return r.status();
  } catch (e) { return `error ${String(e).slice(0, 80)}`; }
}
