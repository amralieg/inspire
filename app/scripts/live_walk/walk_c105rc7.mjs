// REQ-1472: dry-run rc.7 build opens. Rows per viewport (1440x900 and 1280x800): HOME (page, setup wizard skipped, served asset hash),
// DISCOVER (Start wizard, Discover path reaches the Data step), MATCH (Start wizard, Match path opens its next step). Never presses a launch button.
// Usage: --out DIR [--build ASSET_HASH]. One screenshot per row: shots/<ROW>_<viewport>.png.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const res = results(out, { walk: 'c105rc7' });
const browser = await launch();
const steps = (page) => page.evaluate(() => [...document.querySelectorAll('[data-wiz-step]')].map((e) => e.getAttribute('data-wiz-step')));
const text = (page) => page.evaluate(() => document.body.innerText);

async function toPathStep(page) {
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  await page.getByRole('button', { name: /^\s*start new discovery\s*$/i }).first().click({ timeout: 8000 }).catch(() => {});
  await settle(page, 2000);
  for (let i = 0; i < 4 && !(await steps(page)).includes('path'); i++) {
    const name = page.getByLabel(/business name/i);
    if (await name.count() && !(await name.first().inputValue().catch(() => 'x'))) await name.first().fill('Walk test business').catch(() => {});
    const next = page.getByRole('button', { name: /^\s*(next|continue)\b/i });
    if (await next.count() && await next.first().isEnabled().catch(() => false)) { await next.first().click().catch(() => {}); await settle(page, 1500); } else break;
  }
}
async function advance(page, until) {
  for (let i = 0; i < 6 && !(await steps(page)).includes(until); i++) {
    const next = page.getByRole('button', { name: /^\s*(next|continue)\b/i });
    if (await next.count() && await next.first().isEnabled().catch(() => false)) { await next.first().click().catch(() => {}); await settle(page, 1500); } else break;
  }
}

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = async (id, ok, evidence, m) => {
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    await page.screenshot({ path: `${out}/shots/${id}_${viewport}.png` }).catch(() => {});
    res.rows.push({ id: `${id}_${viewport}`, verdict: ok && !bad ? 'PASS' : 'FAIL', evidence, ...d }); res.save();
    console.log(`${ok && !bad ? 'PASS' : 'FAIL'} ${id}_${viewport} ${evidence} console=${d.consoleErrors.length} page=${d.pageErrors.length} bad=${d.badResponses.join(',')}`);
  };
  let m = mark(log);
  await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  const d = await page.request.get(APP + '/api/defaults'); const dj = await d.json().catch(() => ({}));
  const hashOk = a.build ? assets.some((s) => s.includes(a.build)) : assets.length > 0;
  const body = (await text(page)).trim();
  await row('HOME', d.status() === 200 && dj.envSkipsSetupWizard === true && hashOk && body.length > 50 && !(await steps(page)).length,
    `defaults ${d.status()} envSkipsSetupWizard=${dj.envSkipsSetupWizard} agentVersion=${dj.agentVersion} assets=${assets.join(',')} hashMatchesBuild=${hashOk} url=${page.url().replace(APP, '')}`, m);

  m = mark(log);
  await toPathStep(page);
  await page.getByText(/Discover use cases from data/i).first().click().catch(() => {}); await settle(page, 800);
  await advance(page, 'data');
  let t = await text(page);
  await row('DISCOVER', (await steps(page)).includes('data') && /(Find suitable data|find suitable data)/i.test(t) && /(choose it myself|Let me choose)/i.test(t),
    `steps ${(await steps(page)).join(',')}`, m);

  m = mark(log);
  await toPathStep(page);
  const before = (await steps(page)).join(',');
  await page.getByText(/Match use cases to existing data/i).first().click().catch(() => {}); await settle(page, 800);
  await advance(page, 'usecases');
  t = await text(page); const st = (await steps(page)).join(',');
  await row('MATCH', before.includes('path') && st !== before && /match/i.test(t),
    `steps before ${before}; after ${st}`, m);
  await context.close();
}
res.save(); await browser.close();
