// REQ-607 row F01: the MVP build page shows "Follow the job in Databricks", a link to the job run that builds the MVP.
// Usage: --session <id> --uc-id <use case id, e.g. AI008UC004> --vp desktop|laptop
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
if (!a.session || !a['uc-id']) throw new Error('--session and --uc-id required');
const res = results(a.out, { walk: 'req607-follow-job', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const m = mark(log); const r = { id: 'F01_follow_job_button', title: 'Build page offers Follow the job in Databricks, linking to the MVP job run', viewport, theme };
try {
  await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const link = page.locator('a[data-build-job-link]').first();
  await link.waitFor({ state: 'visible', timeout: 60000 });
  r.text = (await link.innerText()).trim();
  r.href = (await link.getAttribute('href')) || '';
  r.target = await link.getAttribute('target');
  const okHref = /(?:\/jobs\/\d+\/runs\/\d+|#job\/\d+\/run\/\d+)/.test(r.href);
  if (r.text !== 'Follow the job in Databricks') r.error = `label "${r.text}"`;
  else if (!okHref) r.error = `href is not a job run URL: ${r.href.replace(/^https?:\/\/[^/]+/, '')}`;
  else if (r.target !== '_blank') r.error = `target ${r.target}`;
  r.hrefPath = r.href.replace(/^https?:\/\/[^/]+/, '');
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
r.shot = `shots/F01_follow_job_button_${viewport}_${theme}.png`;
await page.screenshot({ path: `${a.out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
Object.assign(r, since(log, m));
r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
res.rows.push(r); res.save();
console.log(`${r.rag} ${r.id} ${viewport} ${r.hrefPath || ''} ${r.error || ''}`);
await browser.close();
