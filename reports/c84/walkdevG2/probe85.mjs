// C85 walkdevG2 probe: status and body of the tracking-table reads of the Build page as the walk person (REQ-479).
import * as lib from './walklib.mjs';
const a = lib.args(); const res = lib.results(a.out, { walk: 'probe85' });
const browser = await lib.launch(); const { page } = await lib.openContext(browser, { viewport: 'desktop' });
await page.goto(lib.APP + '/', { waitUntil: 'domcontentloaded' }); await lib.settle(page, 3000);
for (const p of ['implement/money', 'implement/feedback', 'implement/history', 'implement/status', 'implement/context', 'implement/settings', 'implement/runs']) {
  const r = await page.request.get(`${lib.APP}/api/inspire/${p}?session_id=${a.session}&use_case_id=N01-U01`);
  console.log('PROBE', p, r.status(), (await r.text()).slice(0, 400).replace(/\s+/g, ' '));
}
res.save(); await browser.close();
