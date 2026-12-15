// Probe (REQ-045/046/047): opens Review, clicks Open MVP, dumps the page's buttons, textareas and text with a screenshot per stage.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'openmvp-probe', session });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dump = async (tag) => {
  const d = await page.locator('body').evaluate((el) => ({
    url: location.hash,
    text: el.innerText.replace(/\n+/g, ' / ').slice(0, 2500),
    buttons: [...el.querySelectorAll('button,[role=tab]')].map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 50) + (b.disabled ? ' [disabled]' : '')).filter(Boolean),
    inputs: [...el.querySelectorAll('textarea,input[type=text]')].map((i) => (i.placeholder || i.getAttribute('aria-label') || '').slice(0, 80)),
  }));
  console.log(tag, JSON.stringify(d)); res.rows.push({ id: tag, ...d }); res.save();
  await page.screenshot({ path: `${out}/shots/${tag}.png` }).catch(() => {});
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.getByRole('button', { name: /^Open MVP/ }).first().click(); await settle(page, 6000);
await dump('openmvp');
res.log = log; res.save(); await browser.close();
