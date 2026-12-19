// REQ-1425 (REQ-1234): after the sign-in reload (fetchRenewing: two 401s on a read, then one reload) the open Start wizard is open again with its draft.
// The walk opens the Start wizard, types a business name, makes every GET /api/* answer 401 (injected: counted apart, not as a bad response),
// presses Next so the wizard reads, waits for the reload, lifts the 401s, and requires the wizard dialog and the typed name back.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'REQ-1425', title: 'Start wizard survives the sign-in reload' });
const browser = await launch(); let red = 0;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-1425_${viewport}`; const failures = []; let inject = false; let injected = 0; let loads = 0;
  page.on('load', () => { loads++; });
  await context.route('**/api/**', (route) => {
    if (inject && route.request().method() === 'GET') { injected++; return route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"signed out"}' }); }
    return route.continue();
  });
  const NAME = 'Reload walk';
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    const name = page.getByLabel('Business Name', { exact: true }); await name.fill(NAME);
    const dlg = page.locator('[data-wiz-step]').first(); await dlg.waitFor({ state: 'visible', timeout: 15000 });
    const before = loads; inject = true;
    // every wizard read now answers 401; the Next press and the page's own reads reach fetchRenewing
    const reloaded = page.waitForEvent('load', { timeout: 60000 }).then(() => true, () => false);
    await page.getByRole('button', { name: 'Next', exact: true }).click().catch(() => {});
    await page.evaluate(() => fetch('/api/me').catch(() => {})).catch(() => {});
    const did = await reloaded; inject = false;
    if (!did) failures.push(`no sign-in reload happened (injected 401s: ${injected})`);
    await settle(page, 3000);
    const open = await page.locator('[data-wiz-step]').first().waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
    if (!open) failures.push(`the wizard is not open after the reload; url ${page.url().replace(/^https?:\/\/[^/]+/, '')}`);
    else {
      // the wizard resumes on the step the person was on (Next moved it past the name step): step Back to the name field, then read what the person sees
      const field = page.getByLabel('Business Name', { exact: true }); let backs = 0;
      while (!(await field.isVisible().catch(() => false)) && backs < 4) { const back = page.getByRole('button', { name: 'Back', exact: true }); if (!(await back.isVisible().catch(() => false))) break; await back.click().catch(() => {}); backs++; await settle(page, 800); }
      const v = await field.inputValue({ timeout: 5000 }).catch(() => null);
      const kept = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('inspire_wizard_start:')).map((k) => { try { return JSON.parse(sessionStorage.getItem(k)).spec?.businessName; } catch { return null; } })).catch(() => []);
      log.note = `backs ${backs}, stored draft names ${JSON.stringify(kept)}`;
      if (v !== NAME) failures.push(`the draft is not kept: Business Name = ${JSON.stringify(v)}, ${log.note}`);
    }
    log.note = `loads ${before}->${loads}, injected 401 GETs ${injected}, ${log.note || ''}`;
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  const shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
  const bad = log.badResponses.filter((b) => !/^401 GET /.test(b)); // the injected 401s are the fault under test
  const consoleErrors = log.consoleErrors.filter((c) => !/status of 401/.test(c)); // the injected 401s are the fault under test; any other console error counts
  const rag = !failures.length && !consoleErrors.length && !log.pageErrors.length && !bad.length ? 'PASS' : 'FAIL';
  if (rag !== 'PASS') red++;
  console.log(`${rag} ${id} failures=${failures.join(' | ')} console=${consoleErrors.length} page=${log.pageErrors.length} bad=${bad.join(',')} ${log.note || ''}`);
  res.rows.push({ id, viewport, rag, failures, shot, note: log.note, consoleErrors, pageErrors: log.pageErrors, badResponses: bad });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
