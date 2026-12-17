// REQ-616 walk616m: the "Value across all runs" panel on #/start closes by each close control (the toggle button, an X if one exists, Escape, an outside click) and the page behind stays usable.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walk616m' });
const browser = await launch();
const PANEL = '[data-value-all-panel]';
for (const VP of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
  const open = async () => {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const btn = page.getByRole('button', { name: 'Value across all runs', exact: true });
    if (!(await btn.count())) return null;
    await btn.click({ timeout: 8000 }); await settle(page, 1200); return btn;
  };
  const usable = (page2) => page2.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'View all runs'); if (!b) return 'no View all runs button';
    const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return (top === b || b.contains(top)) && !document.querySelector('[role=dialog],[aria-modal=true]') ? 'ok' : `covered by ${top && top.tagName} or a dialog is open`;
  });
  const cases = ['toggle', 'x', 'escape', 'outside'];
  for (const kind of cases) {
    const id = `V616M-close-${kind}`; const m = mark(log); let verdict = 'PASS'; let note = '';
    const btn = await open();
    if (!btn) { res.rows.push({ id: `${VP}_${id}`, verdict: 'BLOCKED', note: 'Value across all runs button not on #/start (no finished runs with value?)' }); res.save(); console.log(VP, id, 'BLOCKED'); continue; }
    const shown = await page.locator(PANEL).count(); const exp0 = await btn.getAttribute('aria-expanded');
    await page.screenshot({ path: `${out}/shots/${VP}_${id}_open.png` }).catch(() => {});
    if (!shown || exp0 !== 'true') { verdict = 'FAIL'; note = `panel did not open: panels=${shown} aria-expanded=${exp0}`; }
    else {
      let acted = true;
      if (kind === 'toggle') await btn.click({ timeout: 8000 });
      else if (kind === 'x') { const x = page.locator(`${PANEL} button, ${PANEL} [aria-label*=close i]`).filter({ hasText: /close|×|✕/i }); if (await x.count()) await x.first().click(); else { acted = false; note = 'no X/close control inside the panel (inline panel, not a dialog)'; } }
      else if (kind === 'escape') await page.keyboard.press('Escape');
      else await page.mouse.click(5, Math.round(page.viewportSize().height - 5));
      await settle(page, 1200);
      const left = await page.locator(PANEL).count(); const exp1 = await btn.getAttribute('aria-expanded'); const use = await usable(page);
      note += ` after: panels=${left} aria-expanded=${exp1} behind=${use}`;
      if (!acted) verdict = 'FAIL'; else if (left || exp1 !== 'false') verdict = 'FAIL'; else if (use !== 'ok') verdict = 'FAIL';
      if (verdict === 'PASS') { await btn.click({ timeout: 8000 }); await settle(page, 800); if (!(await page.locator(PANEL).count())) { verdict = 'FAIL'; note += ' reopen failed'; } }
    }
    await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    if (bad) { verdict = 'FAIL'; note += ` errors: ${JSON.stringify(d).slice(0, 300)}`; }
    res.rows.push({ id: `${VP}_${id}`, verdict, note, ...d }); res.save(); console.log(VP, id, verdict, note);
  }
}
res.save(); await browser.close();
