// C84 walkdevG: read-only walk of REQ-476/479/480/481/482/483/484 on an installed App. Usage: --session <run id>
import * as lib from './walklib.mjs';
const a = lib.args();
const out = a.out; const session = a.session;
const res = lib.results(out, { walk: 'walkdevG' });
const browser = await lib.launch();
const dlg = (p) => p.locator('[role=dialog]');
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const rows = [];
  const row = async (id, title, fn) => {
    const m = lib.mark(log); const r = { id: `${id}_${viewport}`, title, notes: [], failures: [] };
    try { await fn(r); } catch (e) { r.failures.push('step: ' + String(e.message).split('\n')[0].slice(0, 200)); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    const d = lib.since(log, m); Object.assign(r, d);
    r.rag = !r.failures.length && !d.consoleErrors.length && !d.pageErrors.length && !d.badResponses.length ? 'PASS' : 'FAIL';
    console.log(`${r.rag} ${r.id} ${r.failures.join(' | ')} notes=${JSON.stringify(r.notes).slice(0, 700)} con=${d.consoleErrors.length} bad=${d.badResponses.join(',')}`);
    res.rows.push(r); res.save();
  };
  const text = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const goReview = async () => { await page.goto(`${lib.APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await lib.settle(page, 4000); await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }); };
  const dump = async (r, k, n = 1100) => r.notes.push(k + ': ' + (await text(page)).slice(0, n));
  await row('REQ-481', 'Value disclaimer on Start value panel, Review header and footer', async (r) => {
    await page.goto(lib.APP + '/#/', { waitUntil: 'domcontentloaded' }); await lib.settle(page, 2000);
    await page.getByRole('button', { name: /^01 Start|Start$/ }).first().click().catch(() => {}); await lib.settle(page, 5000);
    r.notes.push('start: disclaimers ' + await page.locator('[data-value-disclaimer]').count() + ' ' + (await page.locator('[data-value-disclaimer]').allInnerTexts()).map((x) => x.slice(0, 300)).join(' || '));
    await dump(r, 'startText', 900);
    await goReview();
    const t = await page.locator('[data-value-disclaimer]').allInnerTexts(); r.notes.push('review: disclaimers ' + t.length + ' ' + t.map((x) => x.slice(0, 300)).join(' || '));
    const all = await text(page); r.notes.push('review has promise wording ' + /not a promised value|not a promise/i.test(all) + ' specialist ' + /specialist business value teams/i.test(all));
    if (!t.length) r.failures.push('no [data-value-disclaimer] on Review');
    else if (!/not a promised value/i.test(t.join(' ')) || !/specialist business value teams/i.test(t.join(' '))) r.failures.push('disclaimer wording differs from valueDisclaimer.json');
  });
  await row('REQ-480', 'All-runs value panel: totals only, per-run total', async (r) => {
    await page.goto(lib.APP + '/#/', { waitUntil: 'domcontentloaded' }); await lib.settle(page, 2000);
    await page.getByRole('button', { name: /^01 Start|Start$/ }).first().click().catch(() => {}); await lib.settle(page, 4000);
    const v = page.getByRole('button', { name: /^Value$/ }); r.notes.push('Value tab ' + await v.count()); if (await v.count()) { await v.first().click(); await lib.settle(page, 3000); }
    const t2 = await text(page); r.notes.push('all runs panel ' + /all runs/i.test(t2) + ' hasByRun ' + /by run/i.test(t2) + ' has20M+ ' + /20M\+/.test(t2));
    r.notes.push(t2.slice(t2.search(/value across|all runs/i) > 0 ? t2.search(/value across|all runs/i) : 0).slice(0, 900));
  });
  await row('REQ-476', 'Value dialog: formula line, help per input, no meaningless slides', async (r) => {
    await goReview();
    const b = page.getByRole('button', { name: /^(Calculate value|Edit value|Edit)$/ }); r.notes.push('value buttons ' + await b.count());
    await b.first().click(); await lib.settle(page, 3500);
    r.notes.push('dialogs ' + await page.locator('[role=dialog],dialog,[aria-modal=true]').count());
    await dump(r, 'afterClick', 1500);
    r.notes.push('formula-line ' + await page.locator('[data-formula-line]').count() + ' kind-amount ' + await page.locator('[data-kind-amount]').count());
    r.notes.push('formula ' + (await page.locator('[data-formula-line]').allInnerTexts()).join(' | ').slice(0, 300));
    if (!(await page.locator('[data-formula-line]').count())) r.failures.push('no [data-formula-line] after opening the value editor');
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row('REQ-484', 'Value counter / per-case saved value', async (r) => {
    await goReview(); const t = await text(page); const i = t.search(/DISCOVERY EFFORT SAVED/); r.notes.push(t.slice(Math.max(0, i - 50), i + 800));
    await page.goto(lib.APP + '/#/run', { waitUntil: 'domcontentloaded' }); await lib.settle(page, 4000); await dump(r, 'run page', 700);
    r.notes.push('counter elems ' + await page.locator('[data-value-counter],[data-counter]').count());
  });
  await row('REQ-482', 'Build route spinner; value calc spinner', async (r) => {
    const t0 = Date.now(); await page.goto(lib.APP + '/#/build', { waitUntil: 'commit' });
    let seen = false; try { await page.getByText(/Loading your builds/).first().waitFor({ timeout: 6000 }); seen = true; } catch {}
    r.notes.push(`Loading your builds seen=${seen} within ${Date.now() - t0}ms; animate-spin ${await page.locator('svg.animate-spin').count()}`);
    await lib.settle(page, 3000); await dump(r, 'route', 400);
    await goReview(); const calc = page.getByRole('button', { name: /^Calculate value$/ });
    r.notes.push('Calculate value buttons ' + await calc.count());
    if (await calc.count()) { await calc.first().click(); await page.waitForTimeout(1500); r.notes.push('reading text ' + await page.getByText(/Reading your data to plan the value/).count() + ' spin ' + await page.locator('svg.animate-spin').count()); }
    else r.notes.push('every shown row already valued; reading dialog not reachable read-only');
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row('REQ-483', 'Build step: never blocked, no Send this to', async (r) => {
    await goReview();
    const bodies = []; page.on('response', async (x) => { if (x.status() >= 400 && /implement/.test(x.url())) bodies.push(x.status() + ' ' + new URL(x.url()).pathname + ' ' + (await x.text().catch(() => '')).slice(0, 200)); });
    const b = page.getByRole('button', { name: /Build MVP/ }); r.notes.push('Build MVP buttons ' + await b.count());
    await b.first().click(); await lib.settle(page, 5000);
    const t = await text(page); r.notes.push(t.slice(0, 1000));
    const send = await page.getByText(/Send this to/).count(); const blk = await page.locator('[data-app-reads-blocking]').count(); const by = await page.locator('[data-app-reads-by-you]').count();
    r.notes.push(`sendThis=${send} blocking=${blk} byYou=${by} GRANT=${/GRANT MANAGE/.test(t)} implement errors=${JSON.stringify(bodies)}`);
    if (send || blk || by || /GRANT MANAGE/.test(t)) r.failures.push('permission/grant message shown on Build');
    const build = page.getByRole('button', { name: /^Build/ }); r.notes.push('Build btns disabled: ' + JSON.stringify(await build.evaluateAll((l) => l.map((x) => x.textContent.slice(0, 20) + ':' + x.disabled))));
  });
  await context.close();
}
await browser.close(); res.save();
