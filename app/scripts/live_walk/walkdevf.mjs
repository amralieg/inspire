// walkdevF (REQ-423, REQ-424, REQ-422): the installed App reports its own model-access check on /api/defaults and the wizard is skipped.
// One screenshot per row id on both viewports; rows PASS only with no console errors, page errors or 4xx/5xx.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle, results } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'walkdevF', title: 'model-access self-check on the installed App' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const fails = []; let info = {};
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    info.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    info.hash = page.url().replace(APP, '');
    const d = await page.request.get(APP + '/api/defaults'); info.defaultsStatus = d.status();
    const j = await d.json().catch(() => ({}));
    const ma = j.modelAccess || null;
    info.agentVersion = j.agentVersion; info.modelAccess = ma && { state: ma.state, blocked: ma.blocked, callable: ma.callable, setup: ma.setup, steps: ma.steps, limited: ma.limited, checkedAt: ma.checkedAt };
    if (d.status() !== 200) fails.push(`/api/defaults answered ${d.status()}`);
    if (!ma) fails.push('/api/defaults carries no modelAccess record (REQ-424 4A self-check missing)');
    else {
      if (ma.state !== 'checked') fails.push(`modelAccess.state is ${ma.state}, expected checked`);
      if (ma.blocked) fails.push(`modelAccess.blocked is true; steps=${JSON.stringify(ma.steps)}`);
      if (!ma.blocked && !ma.callable) fails.push('modelAccess names no callable model (REQ-422)');
    }
    if (/setup|wizard/i.test(info.hash) && !/home/i.test(info.hash)) fails.push(`landed on ${info.hash}, the setup wizard was not skipped`);
  } catch (e) { fails.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  for (const id of ['REQ-422', 'REQ-423', 'REQ-424']) {
    await page.screenshot({ path: `${a.out}/shots/${id}_${viewport}.png` }).catch(() => {});
    const bad = log.consoleErrors.length || log.pageErrors.length || log.badResponses.length;
    const row = { id: `${id}_${viewport}`, viewport, failures: fails, shot: `shots/${id}_${viewport}.png`, info, ...log, rag: !fails.length && !bad ? 'PASS' : 'FAIL' };
    if (row.rag !== 'PASS') red++;
    res.rows.push(row);
    console.log(`${row.rag} ${row.id} ${fails.join(' | ')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')}`);
  }
  console.log(JSON.stringify(info));
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
