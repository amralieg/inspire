// C85 walkdevG2: REQ-479 (no 403 on Build page loads), REQ-481 (disclaimer on Review behind Why?), REQ-483 (Build step never blocked). Usage: --session <run id>
import * as lib from './walklib.mjs';
const a = lib.args(); const res = lib.results(a.out, { walk: 'walkdevg85' });
const browser = await lib.launch();
for (const viewport of (a.viewports || 'desktop,laptop').split(',')) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const row = async (id, fn) => {
    const m = lib.mark(log); const r = { id: `${id}_${viewport}`, notes: [], failures: [] };
    try { await fn(r); } catch (e) { r.failures.push('step: ' + String(e.message).split('\n')[0].slice(0, 200)); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    const d = lib.since(log, m); Object.assign(r, d);
    r.rag = !r.failures.length && !d.consoleErrors.length && !d.pageErrors.length && !d.badResponses.length ? 'PASS' : 'FAIL';
    console.log(`${r.rag} ${r.id} ${r.failures.join(' | ')} notes=${JSON.stringify(r.notes).slice(0, 900)} con=${d.consoleErrors.length} bad=${d.badResponses.join(',')}`);
    res.rows.push(r); res.save();
  };
  const goReview = async () => { await page.goto(`${lib.APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await lib.settle(page, 4000); await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }); };
  await row('REQ-479', async (r) => {
    await page.goto(`${lib.APP}/#/build`, { waitUntil: 'domcontentloaded' }); await lib.settle(page, 8000);
    r.notes.push('build page: ' + (await text()).slice(0, 300));
  });
  await row('REQ-481', async (r) => {
    await goReview();
    const why = page.getByRole('button', { name: /^Why\?/ }); r.notes.push('Why buttons ' + await why.count());
    await why.first().click(); await lib.settle(page, 1000);
    const t = await page.locator('[data-value-disclaimer]').allInnerTexts(); r.notes.push('disclaimers ' + t.length + ': ' + t.join(' || ').slice(0, 400));
    if (!/not a promised value/i.test(t.join(' ')) || !/specialist business value teams/i.test(t.join(' '))) r.failures.push('full disclaimer not shown after Why?');
  });
  await row('REQ-483', async (r) => {
    await goReview();
    const b = page.getByRole('button', { name: /^Build MVP$/ }); r.notes.push('Build MVP buttons ' + await b.count());
    await b.first().click(); await lib.settle(page, 4000);
    const trail = [];
    for (let i = 0; i < 8; i += 1) {
      const build = page.getByRole('button', { name: /^Build( MVP)?$/ }).last();
      const dlg = page.locator('[role=dialog]');
      const t = await dlg.count() ? await dlg.first().innerText() : await text();
      trail.push(t.replace(/\s+/g, ' ').slice(0, 160));
      const send = await page.getByText(/Send this to/).count(); const blk = await page.locator('[data-app-reads-blocking]').count(); const by = await page.locator('[data-app-reads-by-you]').count();
      if (send || blk || by || /GRANT MANAGE/.test(t)) r.failures.push(`permission/grant message on step ${i}`);
      if (/Step 4 of 4/.test(t)) {
        const done = async () => !(await dlg.getByText(/Checking (the source tables|access)/).count());
        for (let w = 0; w < 24 && !(await done()); w += 1) await lib.settle(page, 2500);
        const t4 = (await dlg.first().innerText()).replace(/\s+/g, ' ');
        const btns = await dlg.getByRole('button').evaluateAll((l) => l.map((x) => `${x.textContent.trim().slice(0, 28)}:${x.disabled ? 'off' : 'on'}`));
        r.notes.push('step4 buttons ' + JSON.stringify(btns)); r.notes.push('step4 value shown ' + /Value of this use case/.test(t4) + ' text ' + t4.slice(0, 1200));
        if (/Send this to|GRANT MANAGE|Build waits until/.test(t4)) r.failures.push('permission/grant message on the Build step');
        if (!btns.some((b) => /^Build( MVP)?\b.*:on$/.test(b))) r.failures.push('no enabled Build button on the Build step');
        break;
      }
      const next = dlg.getByRole('button', { name: /^Next/ }); if (!await next.count() || await next.first().isDisabled()) { r.notes.push('no enabled Next at step ' + i); break; }
      await next.first().click(); await lib.settle(page, 3500);
    }
    r.notes.push('trail ' + JSON.stringify(trail));
  });
  await context.close();
}
await browser.close(); res.save();
