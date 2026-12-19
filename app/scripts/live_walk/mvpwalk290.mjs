// REQ-290 on a built entity-matching MVP: start an "as is" rebuild from the Review list (Rebuild/Change choices -> wizard "Nothing to build" -> tick as-is -> build)
// and read the row. Phase start submits the build and ends (a build takes longer than 5 min); phase check (--phase check) reads the row and the Build page afterwards.
// Usage: --session ID --uc "Deduplicate Customer Records" [--phase start|check]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvp290', phase: a.phase || 'start' });
const session = a.session; const uc = a.uc;
const browser = await launch();
const { page, log, context } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = page.locator('[role=dialog]');
const rowOf = (title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();
async function row(id, fn) {
  const m = mark(log); const r = { id, steps: [] };
  try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pass = false; }
  r.shot = `shots/${id}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  r.text = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 700);
  r.log = since(log, m); r.rag = r.pass && !r.log.consoleErrors.length && !r.log.badResponses.length ? 'PASS' : 'FAIL'; res.rows.push(r); res.save();
}
const open = async () => { await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000); await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }); };
if ((a.phase || 'start') === 'start') {
  await row('REQ290_start', async (r) => {
    await open();
    r.rowButtons = await rowOf(uc).getByRole('button').allInnerTexts();
    // A built row offers Open MVP; the wizard for it opens from the Build page (Change choices) or a Rebuild button.
    const direct = rowOf(uc).getByRole('button', { name: /^(Re)?build MVP/i }).first();
    if (await direct.count()) await direct.click();
    else {
      await rowOf(uc).getByRole('button', { name: /Open MVP/ }).first().click(); await settle(page, 5000);
      r.buildButtons = await page.getByRole('button').allInnerTexts();
      // A published MVP has no Change choices button: its wizard opens from Add or change features > "Need more than words? ..." (VibeFeatures footer).
      const change = page.getByRole('button', { name: /Change choices|Rebuild MVP/ }).first();
      if (await change.count()) await change.click();
      else {
        await page.getByRole('button', { name: /Add or change features/ }).first().click(); await page.waitForTimeout(1500);
        r.steps.push('opened Add or change features');
        await page.getByRole('button', { name: /Need more than words/ }).first().click();
      }
    }
    await dlg.waitFor({ state: 'visible', timeout: 30000 }); r.steps.push('opened the Start Use Case MVP wizard on the built use case');
    const asIs = dlg.locator('[data-rebuild-as-is]');
    for (let k = 0; k < 14 && !(await asIs.count()); k++) {
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    r.asIsOffered = await asIs.count(); r.wizardText = (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 500);
    if (!r.asIsOffered) throw new Error('wizard never offered the as-is rebuild checkbox');
    await asIs.first().check(); r.steps.push('ticked Rebuild as is');
    await dlg.getByRole('button', { name: /All Good, Build it Now/ }).first().click(); r.steps.push('clicked All Good, Build it Now'); await page.waitForTimeout(8000);
    r.pass = true;
  });
} else {
  await row('REQ290_check', async (r) => {
    await open();
    r.rowButtons = await rowOf(uc).getByRole('button').allInnerTexts();
    r.pass = r.rowButtons.some((t) => /Open MVP/.test(t)) && !r.rowButtons.some((t) => /Building|Rebuild MVP/.test(t));
  });
}
await context.close(); await browser.close(); res.save();
