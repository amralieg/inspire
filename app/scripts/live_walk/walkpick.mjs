// Pure page helpers shared by the live walks (no playwright import, so a fixture test can drive them).
// Use-case row checkboxes are labelled "Select <title>"; the Results header checkbox is "Select all" and is not a use case.
export const UC_SELECT = /^Select (?!all$)/;
// REQ-492: the smallest element holding both one use case's checkbox and its row buttons. A page-wide button match after opening the use case
// detail drawer hits a row the drawer covers (click timeout), so a walk that clicks a row button scopes it with this.
export const rowOfUc = (page, title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
// REQ-650-WALK: a walk that names a use case (--uc) must press THAT row's Calculate value / Edit value button. Clicking the title opens the detail drawer, which covers the list,
// so the page-wide `.first()` button hit a covered row and timed out (run 542469798365060). Scope the button to the smallest element holding the row's checkbox and its button.
export const VALUE_BTN = /^(Calculate value|Edit value)/;
export const valueButtonOfUc = (page, title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: VALUE_BTN }) }).last().getByRole('button', { name: VALUE_BTN }).first();
// REQ-1533 REQ-1541: the value wizard opens from ONE row's own value control. A page-wide match of Calculate value / Edit value, or of the bulk "Calculate value for N", hits the summary
// strip or the bulk bar: that starts a bulk run and opens no dialog by design (REQ-784), so a walk read it as a button that does nothing. A calculated row's control is the Edit panel; Recalculate opens the wizard.
export const VALUE_CTRL = '[data-value-calculate], [data-value-edit]';
export async function openValueWizard(page, row, timeout = 20000) {
  const ctrl = row.locator(VALUE_CTRL).first();
  const edits = (await ctrl.getAttribute('data-value-edit', { timeout })) !== null;
  await ctrl.click({ timeout });
  if (edits) await page.locator('[data-value-edit-panel]').getByRole('button', { name: 'Recalculate' }).click({ timeout });
}
// REQ-1170: the catalog grid labels a schema "Expand <catalog>.<schema>"; a bare `.*<schema>$` also matched a schema that merely ends with it (c_fx vs fx) and tripped strict mode.
export const expandSchemaName = (schema) => new RegExp(`^Expand (?:.*\\.)?${String(schema).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
export const expandSchema = (page, schema) => page.getByRole('button', { name: expandSchemaName(schema) });
// REQ-C87-W03-PICK: --unreadable names tables the signed-in identity cannot read; the Data step renders no checkbox for them, so a walk lists them but never ticks them.
export const tablesToTick = (tables, unreadable = '') => {
  const skip = String(unreadable || '').split(',').filter(Boolean);
  return tables.filter((t) => !skip.some((u) => t === u || t.split('.').pop() === u));
};
// REQ-669: the Data step lists each schema collapsed, so every distinct catalog and catalog.schema among --tables must be expanded, not only the first table's (a second schema's tables were never listed).
export const expansions = (tables) => {
  const cats = [...new Set(tables.map((t) => t.split('.')[0]))];
  const schemas = [...new Set(tables.map((t) => t.split('.').slice(0, 2).join('.')))];
  return { cats, schemas };
};
// C93-W03-PICK-TIMEOUT: the grid renders a checkbox only for a row both the walk identity and the App can read, so a missing checkbox is
// named by its row state (data-grid-state: person = the walk identity cannot read it, app = the App cannot) instead of a bare 20 s timeout.
const PICK_MS = () => Number(process.env.WALK_PICK_MS || process.env.WALK_VISIBLE_MS) || 60000; // schema children load after Expand
const WHY = { person: 'the walk identity cannot read it (grant it USE SCHEMA and SELECT)', app: 'the App cannot read it (grant the App service principal USE SCHEMA and SELECT)', unknown: 'its access is still being checked' };
export async function whyNoCheckbox(page, t) {
  const rows = await page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => `${e.getAttribute('data-grid-row')}|${e.getAttribute('data-grid-state') || ''}`)).catch(() => []);
  const hit = rows.find((r) => r.split('|')[0] === t);
  if (hit) { const st = hit.split('|')[1]; return `table not pickable: ${t} state=${st || 'none'}: ${WHY[st] || 'no checkbox on its row'}`; }
  const near = rows.filter((r) => r.startsWith(`${t.slice(0, t.lastIndexOf('.'))}.`));
  return `table not listed: ${t} after ${PICK_MS()} ms; rows under its schema: ${near.join(', ') || 'none'}`;
}
// Tick each readable table (DOM-click fallback when the sticky banner covers a row) and verify the tick; every unreadable table must show no checkbox.
export async function tickTables(page, tables, unreadable = '') {
  for (const t of tablesToTick(tables, unreadable)) {
    const cb = page.getByRole('checkbox', { name: t, exact: true });
    await cb.waitFor({ state: 'attached', timeout: PICK_MS() }).catch(() => {});
    if (!(await cb.count())) throw new Error(await whyNoCheckbox(page, t));
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await page.waitForTimeout(500); });
    if (!(await cb.isChecked())) throw new Error(`table not ticked: ${t}`);
  }
  for (const t of tables.filter((x) => !tablesToTick([x], unreadable).length)) {
    if (await page.getByRole('checkbox', { name: t, exact: true }).count()) throw new Error(`unreadable table has a checkbox: ${t}`);
  }
}
// One fail dump per failed row: <base>.txt (the error first, written before any page call, then the page text, visible controls and grid
// rows), <base>.html (DOM snapshot of the open dialog or body) and <base>.png. Each page read is capped, so a hung page still leaves the .txt.
const capped = (p, ms = 10000) => Promise.race([p.catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
export async function failDump(page, base, error, fs) {
  fs.writeFileSync(`${base}.txt`, `${error}\n`);
  const body = await capped(page.locator('body').innerText({ timeout: 10000 }));
  const controls = await capped(page.evaluate(() => [...(document.querySelector('[role=dialog]') || document).querySelectorAll('button, a, [role=tab], input, select, textarea')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 90)}`).slice(0, 150)));
  const grid = await capped(page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => `GRID|${e.getAttribute('data-grid-row')}|${e.getAttribute('data-grid-state') || ''}|${e.querySelector('input[type=checkbox]') ? 'CB' : ''}`).slice(0, 200)));
  fs.appendFileSync(`${base}.txt`, `${String(body || '').replace(/\n+/g, ' / ').slice(0, 1500)}\n${(controls || []).join('\n')}\n${(grid || []).join('\n')}\n`);
  const dom = await capped(page.evaluate(() => (document.querySelector('[role=dialog]') || document.body).outerHTML));
  if (dom) fs.writeFileSync(`${base}.html`, dom);
  await capped(page.screenshot({ path: `${base}.png`, fullPage: false, timeout: 10000 }));
}
// C79-JOURNEY-RED (REQ-1088, REQ-1137): a wizard step whose Next stays disabled used to wait 10 min and end in a bare 20 s click timeout, so the walk hung and named no cause.
// Wait at most WALK_NEXT_MS (default 5 min) and name the step, the wait and the page's own hint text.
export async function waitNextEnabled(page, btn, stepLabel, ms = Number(process.env.WALK_NEXT_MS) || 300000) {
  const t0 = Date.now();
  while (await btn.isDisabled()) {
    if (Date.now() - t0 >= ms) {
      const hint = await page.locator('body').innerText({ timeout: 5000 }).then((t) => t.replace(/\s+/g, ' ').slice(0, 200)).catch(() => '');
      throw new Error(`Next stayed disabled on ${stepLabel} for ${Math.round((Date.now() - t0) / 1000)} s (limit ${Math.round(ms / 1000)} s): ${hint}`);
    }
    await page.waitForTimeout(Math.min(5000, Math.max(50, ms / 10)));
  }
}

// REQ-554 walk fix: the use case whose own row offers "Calculate value". The banner link of the same name sits above the table and shares an ancestor with the "Select all" header, so a climb from the first such button returned "all". Climb from each row checkbox instead and stop at the first ancestor that holds a second row checkbox.
export async function rowOfferingCalculate(page) {
  return page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((boxes) => {
    for (const b of boxes) {
      let e = b.parentElement;
      while (e && e.querySelectorAll('input[type=checkbox]').length < 2) {
        if ([...e.querySelectorAll('button')].some((x) => /^Calculate value/.test(x.textContent.trim()))) return b.getAttribute('aria-label').replace(/^Select /, '');
        e = e.parentElement;
      }
    }
    return '';
  });
}
// REQ-435: ranking moves as walks save values, so the use case a brief names may fall outside the listed rows; the walk then takes the first listed row instead of timing out on a missing button.
export async function listedUc(page, want) {
  const titles = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label').replace(/^Select /, '')));
  return titles.includes(want) ? want : (titles[0] || want);
}
// REQ-554 walk fix: whether the picked row offers "Calculate value" is a fact about that row, not the page. The banner link of the same name made a page-wide count non-zero when every listed row already showed "Edit value", so the walk looked for a button the row did not have (click timeout).
export async function pickReviewRow(page, titles) {
  const label = await rowOfferingCalculate(page);
  return { uc: label || titles[0], offersCalculate: Boolean(label) };
}
// REQ-357: when the review phase --wait ends. The Monitor shows "Databricks job: <state>" only when its URL carries a run id; for a session opened without one
// (the Discover walk's session id alone) no job line ever appears, so the finished session itself (the session API the Monitor polls) ends the wait.
export const discoverEnd = (jobLine, session) => {
  if (jobLine && jobLine !== '?') return /Running|Queued|Pending|Waiting|Starting/i.test(jobLine) ? '' : jobLine;
  if (!session || !(session.completed_on || Number(session.completed_percent) >= 100)) return '';
  return String(session.processing_status || '').toLowerCase() === 'failed' ? 'Failed (session finished as failed)' : 'Succeeded (session finished)';
};

export async function secondsToFirstCard(page, text, selector, { steps = 400, stepMs = 3000, now = Date.now } = {}) {
  const t0 = now(); const snaps = [];
  let first = null;
  for (let k = 0; k < steps && first === null; k++) {
    const n = await page.locator(selector).count().catch(() => 0); const t = await text(page);
    if (n > 0) first = (now() - t0) / 1000;
    if (k % 20 === 0) snaps.push(`${Math.round((now() - t0) / 1000)}s cards=${n} :: ${t.replace(/\n+/g, ' / ').slice(0, 300)}`);
    if (first === null) await page.waitForTimeout(stepMs);
  }
  return { first, snaps };
}
