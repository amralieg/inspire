// Served-asset check: fetches the App home over HTTP and records the index-*.js and index-*.css the page references, plus their HTTP status.
// Usage: servedHash.mjs <name> -- --out <dir> [--expect index-XXXX]; row ASSET_HASH is PASS when every referenced asset answers 200 and (if given) the index js name matches --expect.
import { args, launch, openContext, results, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'servedHash' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const row = { id: 'ASSET_HASH' };
try {
  const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  row.status = resp?.status();
  const html = await resp.text();
  row.assets = [...html.matchAll(/(?:src|href)="([^"]*assets\/index-[^"]+)"/g)].map((m) => m[1]);
  row.assetStatus = {};
  for (const u of row.assets) row.assetStatus[u] = (await context.request.get(new URL(u, APP + '/').href)).status();
  row.indexJs = (row.assets.find((u) => u.endsWith('.js')) || '').split('/').pop();
  row.matchesExpected = a.expect ? row.indexJs.startsWith(a.expect) : null;
} catch (e) { row.error = String(e.message).slice(0, 400); }
Object.assign(row, log);
row.rag = !row.error && row.status === 200 && row.assets.length > 0 && Object.values(row.assetStatus).every((s) => s === 200) && row.matchesExpected !== false ? 'PASS' : 'FAIL';
console.log(`${row.rag} ASSET_HASH js=${row.indexJs} assets=${JSON.stringify(row.assetStatus)} ${row.error || ''}`);
res.rows.push(row);
await context.close(); await browser.close(); res.save();
process.exit(row.rag === 'PASS' ? 0 : 1);
