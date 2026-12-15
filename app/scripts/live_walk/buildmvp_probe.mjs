// Probe of the Build MVP wizard (REQ-045/046/047 walks): opens Review, clicks Build MVP on the first use case, dumps each wizard step's controls and a screenshot, walks Next to the last step, never clicks Build unless --build.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'buildmvp-probe', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log } = ctx;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dump = async (tag) => {
  const root = (await page.locator('[role=dialog]').count()) ? page.locator('[role=dialog]').first() : page.locator('body');
  const d = await root.evaluate((el) => ({
    text: el.innerText.replace(/\n+/g, ' / ').slice(0, 1800),
    buttons: [...el.querySelectorAll('button')].map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 50) + (b.disabled ? ' [disabled]' : '')).filter(Boolean),
    radios: [...el.querySelectorAll('[role=radio],input[type=radio]')].map((r) => (r.getAttribute('aria-label') || r.closest('label')?.innerText || r.innerText || '').trim().slice(0, 60)),
    checks: [...el.querySelectorAll('[role=checkbox],input[type=checkbox]')].map((r) => (r.getAttribute('aria-label') || r.closest('label')?.innerText || '').trim().slice(0, 60)),
    inputs: [...el.querySelectorAll('textarea,input[type=text],input:not([type])')].map((i) => (i.placeholder || i.getAttribute('aria-label') || '').slice(0, 80)),
  }));
  note(`${tag}: ${JSON.stringify(d)}`); res.rows.push({ id: tag, ...d }); res.save();
  await page.screenshot({ path: `${out}/shots/${tag}.png` }).catch(() => {});
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await dump('review');
const b = page.getByRole('button', { name: new RegExp(a.btn || '^Build MVP') }).first();
await b.click(); await settle(page, 3000);
const dlg = page.locator('[role=dialog]').first();
for (let i = 0; i < 10; i++) {
  await page.getByText(/^Loading the (steps|use case)/).first().waitFor({ state: 'hidden', timeout: 45000 }).catch(() => {});
  await dump(`step${i}`);
  const fin = dlg.getByRole('button', { name: /Build it Now|^Build( |$)/ });
  if (await fin.count()) {
    if (a.vibe && (await dlg.locator('textarea').count())) { await dlg.locator('textarea').first().fill(String(a.vibe)); await page.waitForTimeout(500); }
    await dump(`buildbtn${i}`);
    if (a.build && !(await fin.last().isDisabled())) { await fin.last().click(); note('clicked Build'); for (let k = 0; k < 6; k++) { await page.waitForTimeout(10000); await dump(`afterbuild${k}`); } }
    break;
  }
  const n = dlg.getByRole('button', { name: 'Next', exact: true });
  for (let w = 0; w < 30 && !(await fin.count()) && (!(await n.count()) || (await n.first().isDisabled().catch(() => true))); w++) await page.waitForTimeout(3000);
  if (await fin.count()) continue;
  if (!(await n.count()) || (await n.first().isDisabled().catch(() => true))) break;
  await n.first().click(); await settle(page, 2500);
}
res.log = log; res.save(); await browser.close();
