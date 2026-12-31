// REQ-418: the identity step ("who sees which rows", data-choice=app-access) is hidden when no source has a row filter or column mask, and shown when one has.
// Usage: --session <session id> --focus <a built (live) use case id> --plain <use case id on tables with no policy> --policied <use case id on a table with a row filter> (all in that session).
// Build custom exists only in the Build next list of a live MVP, for the use cases that share its tables, so each row: open the Build tab on the live use case,
// press the row's Build custom button, go to the "Where it lives" step, read [data-choice=app-access].
import { checks, SCREENS } from './rowwalk.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

async function stepIds(page) { return page.locator('[data-step-go]').evaluateAll((l) => l.map((e) => e.getAttribute('data-step-go'))); }

async function openWhere(page, a, uc) {
  await page.goto(`${(await import('./walklib.mjs')).APP}/#/build/${a.session}/${a.focus}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const lib = await import('./walklib.mjs');
  await lib.settle(page, 3000);
  const btn = page.locator(`[data-build-custom="${uc}"]`).first();
  try { await btn.waitFor({ state: 'visible', timeout: 45000 }); } catch (e) {
    const seen = await page.evaluate(() => ({ hash: location.hash, next: [...document.querySelectorAll('[data-next-step-row]')].map((n) => n.getAttribute('data-next-step-row')), custom: [...document.querySelectorAll('[data-build-custom]')].map((n) => n.getAttribute('data-build-custom')), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
    throw new Error(`no Build custom button for ${uc} on ${a.focus}: ${JSON.stringify(seen)}`);
  }
  const ctx = page.waitForResponse((r) => /implement\/context/.test(r.url()) && r.status() === 200, { timeout: 60000 }).catch(() => null);
  await btn.click();
  const res = await ctx;
  const body = res ? await res.json().catch(() => null) : null;
  await page.locator('[data-wizard-body]').first().waitFor({ state: 'visible', timeout: 60000 });
  await lib.settle(page, 2500);
  // The wizard opens on "How should I build the App?"; the step bar stays on "Loading the steps..." until a choice is made and Next is pressed.
  const adv = page.locator('[data-build-choice="advanced"] input').first();
  if (await adv.count()) {
    await adv.check();
    await page.getByRole('button', { name: /^Next/ }).first().click();
    await page.locator('ol[aria-label="Steps"]').first().waitFor({ state: 'visible', timeout: 60000 });
    await lib.settle(page, 2500);
  }
  const ids = await stepIds(page);
  const where = page.locator('[data-step-go="where"]').first();
  if (await where.count()) { await where.click(); await lib.settle(page, 1500); }
  return { policyTables: body ? body.app_policy_tables : null, ids };
}

export const spec = {
  id: 'REQ-418', title: 'Identity step hidden without a row filter or column mask, shown with one', needs: ['session', 'focus', 'plain', 'policied'],
  async run(page, a, which) {
    const c = checks();
    const uc = which === 'plain' ? a.plain : a.policied;
    let info;
    try { info = await openWhere(page, a, uc); } catch (e) { c.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 600)}`); return { failures: c.failures, info: null }; }
    // Joining an existing App keeps that App's sign-in, so the Where step then lists only the placement (appears when the workspace already holds Apps).
    // The identity choice belongs to a new App: pick Create a new App first.
    const fresh = page.locator('[data-app-place="new"] input[type="radio"]').first();
    if (await fresh.count()) { await fresh.check().catch(() => page.locator('[data-app-place="new"]').first().click()); await page.waitForTimeout(1500); }
    // The Where step folds its panels: the identity choice sits behind its own "Who sees which rows" line, opened with Change.
    const foldLine = await page.locator('[data-fold-line="Who sees which rows"]').count();
    if (foldLine) { await page.getByRole('button', { name: /who sees which rows/i }).first().click(); await page.waitForTimeout(1500); }
    const shown = await page.locator('[data-choice="app-access"]').count();
    const radios = await page.locator('input[name="app-access"]').count();
    c.ok(info.ids.includes('where'), `no "where" step in the step bar: ${info.ids.join(',')}`);
    if (which === 'plain') {
      c.ok(Array.isArray(info.policyTables) && info.policyTables.length === 0, `plain: app_policy_tables should be empty, got ${JSON.stringify(info.policyTables)}`);
      c.ok(shown === 0 && foldLine === 0, `plain: identity step shown (${shown}, fold ${foldLine}) but the source has no row filter or column mask`);
    } else {
      c.ok(Array.isArray(info.policyTables) && info.policyTables.length > 0, `policied: app_policy_tables should name the filtered table, got ${JSON.stringify(info.policyTables)}`);
      c.ok(shown === 1 && radios >= 2, `policied: identity step missing (fieldsets ${shown}, radios ${radios})`);
    }
    return { failures: c.failures, info: { ...info, identityFieldsets: shown, radios } };
  },
};

async function main() {
  const lib = await import('./walklib.mjs');
  const a = lib.args(process.argv.slice(2));
  for (const k of spec.needs) if (!a[k]) throw new Error(`--${k} required`);
  const res = lib.results(a.out, { walk: spec.id, title: spec.title });
  const browser = await lib.launch();
  let red = 0;
  for (const which of ['plain', 'policied']) {
    for (const viewport of SCREENS) {
      const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
      const id = `REQ-418_${which}_${viewport}`;
      const row = { id, viewport, which, title: spec.title };
      try { const r = await spec.run(page, a, which); row.failures = r.failures; row.info = r.info; } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
      row.shot = `shots/${id}.png`;
      await page.screenshot({ path: `${a.out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
      Object.assign(row, log);
      row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
      if (row.rag !== 'PASS') red++;
      console.log(`${row.rag} ${id} failures=${row.failures.join(' | ')} info=${JSON.stringify(row.info)} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
      res.rows.push(row);
      await context.close();
    }
  }
  await browser.close();
  res.save();
  process.exit(red ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
