// Walk a built MVP App: every page of its navigation at 1440x900 and 1280x800. One screenshot per page, own console/4xx/5xx per page.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'mvpapp' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const one = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport };
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 1500);
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    r.rag = !r.error && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    res.rows.push(r); res.save?.(); console.log(r.rag, id, viewport, r.error || '', r.badResponses.join(','), 'con=' + r.consoleErrors.length);
  };
  await one('REQ-017_app_home', 'MVP App opens', async () => {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000);
    const t = await page.locator('body').innerText(); writeFileSync(`${out}/app_home_${viewport}.txt`, t);
    const ctl = await page.evaluate(() => [...document.querySelectorAll('a,button,[role=tab]')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 60)).filter(Boolean));
    writeFileSync(`${out}/app_controls_${viewport}.txt`, ctl.join('\n'));
    const words = t.split(/\s+/).filter(Boolean).length; const blocks = await page.locator('h1,h2,h3').count();
    if (resp.status() >= 400) throw new Error('status ' + resp.status());
    return { status: resp.status(), words, headings: blocks, h1: await page.locator('h1').count(), text: t.slice(0, 400) };
  });
  await one('REQ-017_app_screen', 'MVP App: Screen view (the decision list page)', async () => {
    await page.getByRole('button', { name: 'Screen', exact: true }).or(page.getByText('Screen', { exact: true })).first().click({ timeout: 10000 }); await settle(page, 6000);
    const t = await page.locator('body').innerText(); writeFileSync(`${out}/app_screen_${viewport}.txt`, t);
    const els = await page.evaluate(() => document.querySelectorAll('button,a,input,select,th,td').length);
    return { words: t.split(/\s+/).filter(Boolean).length, interactiveAndCells: els, h1: await page.locator('h1').count(), text: t.slice(0, 500) };
  });
  await one('REQ-017_app_genie', 'MVP App: Ask Genie, first suggestion chip answered', async () => {
    await page.getByRole('button', { name: 'Genie', exact: true }).or(page.getByText('Genie', { exact: true })).first().click({ timeout: 10000 }); await settle(page, 3000);
    const chip = page.getByRole('button', { name: /Pareto bridge/ }).first(); await chip.click({ timeout: 10000 });
    let t = ''; for (let k = 0; k < 30; k++) { await page.waitForTimeout(4000); t = await page.locator('body').innerText(); if (!/Thinking|Working|Asking/i.test(t) && k > 2) break; }
    writeFileSync(`${out}/app_genie_${viewport}.txt`, t);
    return { text: t.slice(-500) };
  });
  await context.close();
}
res.save?.();
await browser.close();
