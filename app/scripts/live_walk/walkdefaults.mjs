// REQ-346 live proof helper: open the installed App home page once and record whether the setup wizard was skipped.
// Records the /api/defaults response as the page loads it (host and ids redacted to present/absent), the page text and one screenshot.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const out = args().out;
const res = results(out, { walk: 'defaults' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const row = { id: 'DEFAULTS_HOME' };
const seen = [];
page.on('response', async (r) => {
  if (!r.url().includes('/api/defaults')) return;
  try { seen.push({ status: r.status(), body: await r.json() }); } catch (e) { seen.push({ status: r.status(), error: String(e.message).slice(0, 120) }); }
});
try {
  const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  row.status = resp?.status();
  await settle(page, 6000);
  row.text = (await page.locator('body').innerText()).slice(0, 500);
  row.shot = 'shots/DEFAULTS_HOME.png';
  await page.screenshot({ path: `${out}/${row.shot}`, fullPage: false });
} catch (e) {
  row.error = String(e.message).slice(0, 400);
}
const redact = (v) => (typeof v === 'string' ? (v ? '<set>' : '') : v);
row.defaults = seen.map((s) => ({ status: s.status, error: s.error, body: s.body && Object.fromEntries(Object.entries(s.body).map(([k, v]) => [k, typeof v === 'boolean' || typeof v === 'number' ? v : redact(v)])) }));
row.wizardSkipped = seen.some((s) => s.body && s.body.envSkipsSetupWizard === true);
Object.assign(row, log);
row.rag = !row.error && row.status === 200 && row.wizardSkipped ? 'PASS' : 'FAIL';
console.log(`${row.rag} ${row.id} status=${row.status} wizardSkipped=${row.wizardSkipped} defaults=${seen.length}`);
res.rows.push(row);
writeFileSync(`${out}/defaults_capture.json`, JSON.stringify(row.defaults, null, 1));
await context.close();
await browser.close();
res.save();
process.exit(row.rag === 'PASS' ? 0 : 1);
