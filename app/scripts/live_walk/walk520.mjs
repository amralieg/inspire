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
      // Same column definition as the decided test req520_wideLayout: the deepest element holding every visible leaf, judged by its content box.
      const measure = (sel) => page.evaluate((sel) => {
        const vw = document.documentElement.clientWidth;
        const root = document.querySelector(sel);
        if (!root) return { vw, noMain: true, scripts: [] };
        const skip = (el) => {
          if (el.closest('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], [aria-hidden="true"], [data-review-reader]')) return true;
          for (let p = el; p && p !== root; p = p.parentElement) {
            const cs = getComputedStyle(p);
            if (cs.position === 'fixed' || cs.position === 'absolute' || cs.pointerEvents === 'none') return true;
          }
          return false;
        };
        const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true }); };
        const CTRL = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea, button';
        const leaves = [...root.querySelectorAll('*')].filter((el) => {
          if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return false;
          if (!shown(el) || skip(el)) return false;
          if (el.matches(CTRL) || el.matches('img, svg, canvas')) return true;
          return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        });
        let col = leaves[0] || root;
        for (const leaf of leaves) while (!col.contains(leaf)) col = col.parentElement;
        const cs = getComputedStyle(col), r = col.getBoundingClientRect();
        const l = r.left + parseFloat(cs.paddingLeft), rr = r.right - parseFloat(cs.paddingRight);
        return { vw, l, r: rr, leaves: leaves.length, scroll: document.documentElement.scrollWidth > vw + 1, scripts: [...document.scripts].map((s) => s.src).filter(Boolean) };
      }, sel);
      // Home is full-bleed sections, each holding its own column: judge every section like the decided test; the other pages judge main.
      let m;
      if (name === 'HOME') {
        const SEC = '.overflow-y-auto.scrollbar-hide > section';
        const count = await page.evaluate((q) => document.querySelectorAll(q).length, SEC);
        if (count < 5) throw new Error(`Home has ${count} sections`);
        let worst = null;
        for (let i = 0; i < count; i += 1) {
          await page.evaluate(([q, k]) => { const all = document.querySelectorAll(q); all[k].scrollIntoView({ behavior: 'instant' }); all.forEach((x, j) => x.toggleAttribute('data-req520-probe', j === k)); }, [SEC, i]);
          await page.waitForTimeout(1400);
          const f = await measure('[data-req520-probe]');
          if (f.noMain) continue;
          const w = f.r - f.l, off = Math.abs(f.l - (f.vw - f.r));
          if (!worst || w > worst.w || (w === worst.w && off > worst.off)) worst = { ...f, w, off };
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        m = worst || { noMain: true, scripts: [] };
      } else m = await measure('main');
      m.scripts.forEach((s) => hashes.add(s.split('/').pop()));
      if (m.noMain) throw new Error('no measurable root');
      row.column = Math.round(m.r - m.l); row.leftGap = Math.round(m.l); row.rightGap = Math.round(m.vw - m.r); row.hscroll = m.scroll;
      row.centred = Math.abs(row.leftGap - row.rightGap) <= 2;
      row.shot = `shots/${id}.png`;
      await page.screenshot({ path: `${a.out}/${row.shot}` });
      row.capOk = viewport === 'laptop' || row.column <= cap + 2; // 1280 is the decided test's must-keep case: centred, no scroll, cap not judged
    } catch (e) { row.error = String(e.message).slice(0, 300); }
    row.log = { console: log.consoleErrors.length, page: log.pageErrors.length, bad: log.badResponses };
    row.rag = !row.error && (row.status === undefined || row.status === 200) && row.capOk && row.centred && !row.hscroll && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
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
