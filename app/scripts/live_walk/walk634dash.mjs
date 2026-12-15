// REQ-634 R03 (1440x900) and R04 (1280x800): the published dashboard of the generated MVP renders with data and no sign-in page.
// Usage: --dash <dashboard id> [--ws <workspace id>]. Bearer (walk SP) is added only to requests to the workspace host, never to ui-assets hosts (CORS).
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { args, VIEWPORTS, results, settle } from './walklib.mjs';
const a = args(); const HOST = process.env.WALK_HOST; const TOKEN = process.env.WALK_TOKEN;
if (!a.dash || !HOST || !TOKEN) throw new Error('--dash, WALK_HOST and WALK_TOKEN required');
const SIGNIN = /(sign in|log in|continue with google|single sign-on|login)/i;
const res = results(a.out, { walk: 'REQ-634-R03-R04', title: 'Published dashboard renders' });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let red = 0;
for (const [id, viewport] of [['R03', 'desktop'], ['R04', 'laptop']]) {
  const vp = VIEWPORTS[viewport];
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); route.continue(u.host === new URL(HOST).host ? { headers: { ...route.request().headers(), authorization: `Bearer ${TOKEN}` } } : {}); });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const log = { consoleErrors: [], badResponses: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(m.text().split(TOKEN).join('***').slice(0, 300)); });
  page.on('response', (r) => { if (r.status() >= 400) log.badResponses.push(`${r.status()} ${new URL(r.url()).host === new URL(HOST).host ? 'ws' : 'other'} ${new URL(r.url()).pathname.slice(0, 60)}`); });
  const row = { id, viewport, title: 'Published dashboard renders', failures: [] };
  const urls = [`${HOST}/dashboardsv3/${a.dash}/published${a.ws ? `?o=${a.ws}` : ''}`, `${HOST}/embed/dashboardsv3/${a.dash}${a.ws ? `?o=${a.ws}` : ''}`];
  for (const u of urls) {
    row.failures = []; row.tried = (row.tried || []).concat(new URL(u).pathname);
    try { await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000); } catch (e) { row.failures.push(`goto: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
    const body = (await page.locator('body').innerText().catch(() => '')).trim();
    row.finalHost = new URL(page.url()).host === new URL(HOST).host ? 'workspace' : 'external:' + new URL(page.url()).host.split('.').slice(-2).join('.');
    row.bodyLen = body.length; row.signin = SIGNIN.test(body.slice(0, 600));
    const charts = await page.locator('canvas, svg, table, [role=table], [data-testid*=widget]').count();
    row.charts = charts;
    if (row.finalHost !== 'workspace' || row.signin) row.failures.push('sign-in page, no workspace UI session for the walk principal');
    else if (body.length < 100 || charts < 1) row.failures.push('dashboard blank or no widgets');
    await page.screenshot({ path: `${a.out}/shots/${id}_${viewport}_${urls.indexOf(u)}.png` }).catch(() => {});
    if (!row.failures.length) break;
  }
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length ? 'PASS' : 'FAIL'; if (row.rag !== 'PASS') red++;
  console.log(JSON.stringify(row)); res.rows.push(row); await ctx.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
