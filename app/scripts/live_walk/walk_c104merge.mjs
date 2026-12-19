// REQ-257 walk (g257r2: the Merge choice is clicked; Accept is an In-progress status and never reaches the Merge tab)
// c104w30r4s REQ-257 walk on the entity-matching side App: Merge tab Unmerge, per-row Reopen, "Data refreshed" and "App published" lines.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle, mark, since } from './walklib.mjs';
const a = args(); const VP = a.viewport || 'desktop'; const out = a.out;
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const steps = []; const note = (k, v) => { steps.push({ k, v }); writeFileSync(`${out}/merge_${VP}.json`, JSON.stringify({ steps, log }, null, 1)); console.log(k, JSON.stringify(v).slice(0, 400)); };
const ctl = () => page.evaluate(() => [...document.querySelectorAll('button,[role=tab]')].map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean));
const shot = (n) => page.screenshot({ path: `${out}/shots/REQ-257_${n}_${VP}.png` }).catch(() => {});
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.getByText('Screen', { exact: true }).first().click().catch(() => {}); await settle(page, 4000);
note('lines', await page.evaluate(() => (document.body.innerText.match(/.*(Data refreshed|App published|Updated).*/g) || []).slice(0, 8)));
const tab = (n) => page.locator('button').filter({ hasText: new RegExp('^' + n + '\\s*\\d+$') }).first();
const body = () => page.evaluate(() => document.body.innerText);
await page.locator('[data-choice="merge"]').first().click().catch((e) => note('accept-fail', String(e.message).slice(0, 120))); await page.waitForFunction(() => !document.body.innerText.includes('Saving…'), null, { timeout: 90000 }).then(() => note('save-finished', true)).catch(() => note('save-still-running-after-90s', true)); await settle(page, 3000);
note('after-accept', (await body()).slice(0, 600)); note('controls-after-accept', (await ctl()).filter((c) => !/^(Move|Filter)/.test(c)).slice(0, 60)); await shot('afterAccept');
await tab('Merge').click().catch((e) => note('merge-tab-fail', String(e.message).slice(0, 120))); await settle(page, 3000);
const mc = await ctl(); note('merge-tab-controls', mc.filter((c) => !/^(Move|Filter)/.test(c)).slice(0, 60)); await shot('mergeTab');
const un = page.locator('[data-unmerge],[data-row-undo]').or(page.getByRole('button', { name: /Unmerge/i })); note('unmerge-count', await un.count());
if (await un.count()) { await un.first().click().catch((e) => note('unmerge-click-fail', String(e.message).slice(0, 120))); await settle(page, 4000); note('after-unmerge-merge-count', (await ctl()).filter((c) => /^(Merge|Open)\n/.test(c))); await shot('afterUnmerge'); }
const ro = page.getByRole('button', { name: /Reopen/i }); note('reopen-count', await ro.count());
note('lines', ((await body()).match(/.*(Data refreshed|App published|published|refreshed).*/gi) || []).slice(0, 8));
await browser.close();
