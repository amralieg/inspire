// walk226 (REQ-226): press "Build with these choices" in the Build MVP wizard, then read the Permission Required dialog the build raises.
// The grantee of every GRANT line must be named in plain words by the dialog's own copy (who runs the grants and who receives them),
// so "admins" never stands next to the App identity unexplained. A dialog that never opens is a FAIL (the state is not reachable), never a silent PASS.
// Usage: --session <id> [--uc <use case title; default: first row with a Build MVP button>]. Writes req226_<width>.json beside the shots.
import { checks, main } from './rowwalk.mjs';
// Pure: grant text + dialog copy -> failures. Grantees are the identifiers after TO in each GRANT line.
export function granteesOf(text) { return [...new Set([...String(text).matchAll(/\bTO\s+`([^`]+)`/g)].map((m) => m[1]))]; }
export function judge(dialogText, statements) {
  const f = [];
  const grantees = granteesOf(statements);
  if (!/Permission Required/i.test(dialogText)) f.push('the dialog title is not Permission Required');
  if (!grantees.length) f.push('no GRANT line with a grantee in the dialog');
  const copy = String(dialogText).replace(/\bTO\s+`[^`]+`/g, '');
  const roles = grantees.filter((g) => /^admins?$/i.test(g));
  for (const g of roles) if (!new RegExp(`\\b${g}\\b`, 'i').test(copy)) f.push(`grantee ${g} is a group but no copy in the dialog names it as a group`);
  if (roles.length && !/\b(group|read access|these commands give)\b/i.test(copy)) f.push('the dialog never says who receives the admins grant');
  return f;
}
// Pure: the use case to build = the wanted one, else the first whose row offers a Build/Rebuild MVP button. A row already building has no such button, so picking titles[0] blindly timed out (run 477605578682037).
export function pickBuildable(rows, want) {
  const ok = rows.filter((r) => r.canBuild);
  if (want) return ok.find((r) => r.title === want)?.title ?? null;
  return ok[0]?.title ?? null;
}
export const BUILD_BTN = /^(Re)?build MVP/i;
export const spec = {
  id: 'REQ-226', title: 'Build Permission Required dialog names its grantees', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const dlg = page.locator('[role=dialog]').filter({ has: page.getByRole('button', { name: /^Next|Build with these choices|All Good, Build it Now/i }) }).last();
    await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().waitFor({ timeout: 90000 });
    const titles = await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label').replace(/^Select /, '')));
    a.titles = titles;
    const rowOf = (t) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${t}`, exact: true }) }).filter({ has: page.getByRole('button', { name: BUILD_BTN }) }).last();
    const rows = [];
    for (const t of titles) rows.push({ title: t, canBuild: (await rowOf(t).count()) > 0 });
    a.buildable = rows;
    const uc = pickBuildable(rows, a.uc);
    if (!uc) throw new Error(`no use case row offers Build MVP (rows: ${rows.map((r) => `${r.title}=${r.canBuild}`).join(', ')})`);
    await rowOf(uc).getByRole('button', { name: BUILD_BTN }).first().click({ timeout: 15000 });
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    a.chosen = uc; a.clicks = [`Select ${uc}`, 'Build MVP'];
    const perm = page.locator('[data-permission-dialog]');
    for (let k = 0; k < 30; k++) {
      await page.waitForTimeout(2500);
      const now = dlg.locator('[data-build-now]');
      if (await now.count() && await now.first().isEnabled().catch(() => false)) { await now.first().click({ timeout: 10000 }); a.clicks.push('Build with these choices'); break; }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) { const fin = dlg.getByRole('button', { name: /All Good, Build it Now/ }); if (await fin.count()) { await fin.first().click(); a.clicks.push('All Good, Build it Now'); } break; }
      await n.first().click({ timeout: 10000 }); a.clicks.push('Next');
    }
    a.dialogOpen = await perm.first().waitFor({ state: 'visible', timeout: 90000 }).then(() => true, () => false);
    if (a.dialogOpen) {
      const adv = perm.locator('[data-permission-advanced]');
      if (await adv.count()) { const open = await adv.first().evaluate((e) => e.open); if (!open) await adv.first().locator('summary').first().click(); await page.waitForTimeout(800); }
      a.dialogText = await perm.first().innerText();
      a.statements = await perm.locator('[data-permission-statements], [data-permission-box]').allInnerTexts().then((t) => t.join('\n'));
    } else a.dialogText = (await page.locator('body').innerText().catch(() => '')).slice(0, 1500);
    const { writeFileSync, mkdirSync } = await import('node:fs'); mkdirSync(`${a.out}/shots`, { recursive: true });
    await page.screenshot({ path: `${a.out}/shots/REQ-226_${page.viewportSize().width}.png` }).catch(() => {});
    writeFileSync(`${a.out}/req226_${page.viewportSize().width}.json`, JSON.stringify({ chosen: a.chosen, clicks: a.clicks, dialogOpen: a.dialogOpen, grantees: granteesOf(a.statements || a.dialogText), dialogText: a.dialogText, statements: a.statements }, null, 1));
  },
  async expect(page, a) {
    const c = checks();
    if (!a.dialogOpen) { c.failures.push('Permission Required did not open after Build with these choices'); return c.failures; }
    c.failures.push(...judge(a.dialogText, a.statements || a.dialogText));
    return c.failures;
  },
};
main(spec, import.meta.url);
