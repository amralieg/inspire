// REQ-569 walk: use case ids print as AIx-UCx / AIxxxUCyyy everywhere; the old Nx-Ux form never shows on screen.
// Usage: [--session <run id with use cases>] [--build <short sha or asset hash>]. Without --session the walk checks the home page, the served asset hash
// and the served bundle (the id helper is shipped, old form only as a parse rule); with --session it also opens the Review page and reads every use case id.
import { checks, main } from './rowwalk.mjs';
export const OLD_ID = /\bN\d+-U\d+\b/;
export const NEW_ID = /\bAI\d+-?UC\d+\b/;
export const spec = {
  id: 'REQ-569', title: 'Use case ids shown as AIx-UCx / AIxxxUCyyy, never Nx-Ux', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/'),
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(!OLD_ID.test(body), `old Nx-Ux id on screen: ${(OLD_ID.exec(body) || [])[0]}`);
    const html = await page.content();
    const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    c.ok(assets.length > 0, 'no served JS asset found in the page');
    const hash = (assets[0] || '').match(/-([A-Za-z0-9_]{6,})\.js$/)?.[1] || '';
    console.log(`served asset ${assets[0] || 'none'} hash=${hash} health.build=${JSON.stringify(await page.evaluate(() => fetch('/api/health').then((r) => r.json()).then((j) => j.build).catch(() => null)))}`);
    if (a.build) c.ok(assets.some((s) => s.includes(a.build)), `served asset hash does not contain build ${a.build}`);
    let found = 0;
    const seen = new Set(); const queue = [...assets];
    while (queue.length && seen.size < 80) {
      const s = queue.shift(); if (seen.has(s)) continue; seen.add(s);
      const js = await page.evaluate((u) => fetch(u).then((r) => r.text()).catch(() => ''), s);
      if (!seen.size || seen.size === 1) console.log(`fetched ${s} ${js.length} bytes`);
      if (/`AI\$\{[^}]+\}-UC\$\{[^}]+\}`/.test(js) && /\^N\(\\d\+\)-U\(\\d\+\)\$/.test(js)) found++;
      for (const m of js.matchAll(/["'`.\/]((?:[\w.-]+\/)*[\w.-]+-[\w-]{6,}\.js)["'`]/g)) { const f = m[1].replace(/^\.\//, ''); queue.push(f.startsWith('/') ? f : `/assets/${f.replace(/^assets\//, '')}`); }
    }
    console.log(`scanned ${seen.size} js files, parser found in ${found}`);
    c.ok(found > 0, 'served bundle has no displayId printer (old Nx-Ux rewritten to AIx-UCx)');
    if (a.session) {
      const ids = (body.match(/\bAI\d+-?UC\d+\b/g) || []);
      c.ok(ids.length > 0, 'Review page shows no AIx-UCx use case id');
      console.log(`review ids shown: ${[...new Set(ids)].slice(0, 8).join(',')}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
