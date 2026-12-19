// REQ-483 probe: Build click on the Review list; records dialog text, console errors and 4xx/5xx; records whether the one-click grant is offered (never clicks it).
// Never clicks a confirm/submit control: a confirmed build creates an App (hard stop).
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const info = { console: [], bad: [], api: [] };
page.on('console', (m) => { if (m.type() === 'error') info.console.push(m.text().slice(0, 300)); });
page.on('response', (r) => { const u = r.url(); if (r.status() >= 400) info.bad.push(`${r.status()} ${u.slice(0, 160)}`); if (/implement\/(preflight|grant-access|submit)/.test(u)) info.api.push(`${r.request().method()} ${r.status()} ${u.split('?')[0].slice(-40)}`); });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
const uc = a.uc || 'Match Duplicate Customer Records';
await page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }).waitFor({ state: 'visible', timeout: 60000 });
const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
const btn = row.getByRole('button', { name: /^(Re)?build MVP/i }).first();
info.buildEnabled = await btn.isEnabled();
await btn.click({ timeout: 15000 }); await page.waitForTimeout(4000);
info.dialogs = await page.locator('[role=dialog]').allInnerTexts();
info.dialogButtons = await page.locator('[role=dialog] button').allInnerTexts();
await page.screenshot({ path: `${a.out}/before_grant.png` });
const g = page.getByRole('button', { name: /read these tables|grant/i }).first();
// grantReads() calls buildNow() after a successful grant, which submits a build and creates an App (hard stop): record the offer, never click it.
info.grantOffered = (await g.count()) > 0;
info.finalDialogs = await page.locator('[role=dialog]').allInnerTexts();
await page.screenshot({ path: `${a.out}/probe.png` });
writeFileSync(`${a.out}/probe.json`, JSON.stringify(info, null, 1));
await browser.close(); console.log(JSON.stringify(info).slice(0, 1500));
