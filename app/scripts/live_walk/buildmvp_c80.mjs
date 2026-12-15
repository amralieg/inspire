// Build MVP from Review: open the first use case's Build MVP wizard, take Recommended, App with Genie, Create a new App, then press the final Build. Records every non-GET App response so the MVP run id is on file. Args: --session ID --out DIR [--uc TITLE] [--name APPNAME]
import { args, APP, launch, openContext, settle } from './walklib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop' });
const steps = []; const posts = [];
page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && r.request().method() !== 'GET') posts.push(`${r.status()} ${r.request().method()} ${u.pathname} ${(await r.text().catch(() => '')).slice(0, 2500)}`); } catch (e) { /* ignore */ } });
const dlg = page.locator('[role=dialog]');
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  if (a.list) { steps.push({ titles: await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label'))) }); throw new Error('list only'); }
  const btn = a.uc
    ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last().getByRole('button', { name: /Build MVP/ }).first()
    : page.getByRole('button', { name: /Build MVP/ }).first();
  await btn.click(); await settle(page, 4000);
  for (let k = 0; k < 8; k++) {
    for (let w = 0; w < 40 && /Loading the/.test(await page.locator('body').innerText().catch(() => '')); w++) await page.waitForTimeout(3000);
    const txt = (await dlg.first().innerText().catch(() => '')).replace(/\n+/g, ' / ');
    const btns = await dlg.getByRole('button').allInnerTexts().catch(() => []);
    steps.push({ step: k, txt: txt.slice(0, 700), btns });
    await page.screenshot({ path: `${a.out}/shots/build${k}.png` }).catch(() => {});
    if (k === 2 && a.name) { const f = dlg.getByRole('textbox').first(); if (await f.count()) { await f.fill(a.name); steps.push({ named: a.name }); } }
    for (let w = 0; w < 40 && (await dlg.getByRole('button', { name: /Checking access/ }).count()); w++) await page.waitForTimeout(3000);
    const fin = dlg.getByRole('button', { name: /^(Build|Build MVP|Build the MVP|Start build|Build it|All Good, Build it Now)\b/ });
    steps.push({ btnsNow: await dlg.getByRole('button').allInnerTexts().catch(() => []) });
    if (await fin.count()) { await fin.first().click(); steps.push({ clicked: await fin.first().innerText() }); await page.waitForTimeout(15000); break; }
    const next = dlg.getByRole('button', { name: /^Next/ }).first();
    for (let w = 0; w < 40 && (await next.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await next.click(); await page.waitForTimeout(3000);
  }
  await page.screenshot({ path: `${a.out}/shots/after_build.png` }).catch(() => {});
  steps.push({ after: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 800) });
} catch (e) { steps.push({ error: String(e.message).slice(0, 500) }); }
writeFileSync(`${a.out}/results.json`, JSON.stringify({ steps, posts, log }, null, 1));
await browser.close();
console.log('build done', JSON.stringify(steps.map((s) => s.clicked || s.error || '').filter(Boolean)));
