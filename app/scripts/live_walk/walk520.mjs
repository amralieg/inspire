// REQ-520 walk: every page's content column is centred and no wider than its cap; no horizontal scroll; 0 console errors, no 4xx/5xx.
// Caps (layout.js): working pages 1440, Home 1280, Launch/Generate data/Setup forms 1040. One screenshot per page and viewport.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk520' });
const PAGES = [['HOME', '#/', 1280], ['START', '#/start', 1440], ['LAUNCH', '#/launch', 1040], ['GENDATA', '#/generate-data', 1040], ['RUN', '#/run', 1440]];
const browser = await launch();
let red = 0;
const hashes = new Set();
for (const viewport of ['desktop', 'laptop', 'wide']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  for (const [name, route, cap] of PAGES) {
    const id = `REQ-520_${name}_${viewport}`;
    const row = { id, viewport, route, cap };
    try {
      const resp = await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      row.status = resp?.status();
      await settle(page, 4000);
      const m = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        let l = 1e9, r = 0;
        for (const e of document.querySelectorAll('main *')) {
          const s = getComputedStyle(e);
          if (s.position === 'fixed' || s.position === 'absolute' || e.closest('[aria-hidden=true],[role=dialog]')) continue;
          if (!(e.children.length === 0 || e.tagName === 'INPUT' || e.tagName === 'IMG')) continue;
          const b = e.getBoundingClientRect();
          if (b.width < 1 || b.height < 1) continue;
          l = Math.min(l, b.left); r = Math.max(r, b.right);
        }
        const hdr = document.querySelector('header,nav');
        return { vw, l, r, scroll: document.documentElement.scrollWidth > vw + 1, scripts: [...document.scripts].map((s) => s.src).filter(Boolean) };
      });
      m.scripts.forEach((s) => hashes.add(s.split('/').pop()));
      row.column = Math.round(m.r - m.l); row.leftGap = Math.round(m.l); row.rightGap = Math.round(m.vw - m.r); row.hscroll = m.scroll;
      row.centred = Math.abs(row.leftGap - row.rightGap) <= 2;
      row.shot = `shots/${id}.png`;
      await page.screenshot({ path: `${a.out}/${row.shot}` });
      row.capOk = row.column <= cap + 2;
    } catch (e) { row.error = String(e.message).slice(0, 300); }
    row.log = { console: log.consoleErrors.length, page: log.pageErrors.length, bad: log.badResponses };
    row.rag = !row.error && row.status === 200 && row.capOk && row.centred && !row.hscroll && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} column=${row.column} cap=${cap} gaps=${row.leftGap}/${row.rightGap} hscroll=${row.hscroll} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
    res.rows.push(row);
  }
  await context.close();
}
console.log('served assets: ' + [...hashes].join(' '));
res.meta = { ...(res.meta || {}), assets: [...hashes] };
await browser.close();
res.save();
process.exit(red ? 1 : 0);
