// hz27: find a finished run on the App (first "Open" under Finished), then run the row walks of REQ-594c/e, 779, 594k/595a and 780 on it, each into its own folder under --out.
import { launch, openContext, settle, args } from './walklib.mjs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const a = args(); const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.WALK_APP.replace(/\/$/, '');
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${base}/#/runs`, { waitUntil: 'domcontentloaded' });
await settle(page, 8000);
const fin = page.getByText(/^Finished \(\d+\)/).first();
await fin.click().catch(() => {});
await settle(page, 2000);
const open = page.locator('button, a').filter({ hasText: /^Open$/ });
const want = Number(a.nth || 0);
const idx = (await open.count()) - 1; // the last Open buttons belong to the Finished group
console.log('OPEN buttons', idx + 1);
let session = a.session || '';
if (!session) {
  const target = open.nth(Math.max(0, (await open.count()) - 134 + want)); // first Finished row
  await target.click();
  await settle(page, 5000);
  session = (/#\/(?:review|run|runs|monitor)\/([^/?#]+)/.exec(page.url()) || [])[1] || '';
  console.log('URL', page.url().replace(base, ''));
}
await browser.close();
console.log('SESSION', session);
if (!session) process.exit(1);
for (const [name, script] of [['walk779', 'walk779.mjs'], ['walkc104w99', 'walkc104w99.mjs'], ['walk594cde', 'walk594cde.mjs'], ['walk594c', 'walk594c.mjs']]) {
  const r = spawnSync('node', [join(here, script), '--out', join(a.out, name), '--session', session], { stdio: 'inherit', env: process.env, timeout: 600000 });
  console.log(`CHILD ${name} rc=${r.status}`);
}
