// Read-only walk of REQ-812 (value map wave chart), REQ-530 (portfolio/value/priority views), REQ-634 dashboard part (Build/Run + Overview), both viewports.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'c72walk', session }); const browser = await launch();
const sel = (s) => `[data-${s}]`;
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
  const row = async (id, fn) => {
    const m = mark(log); const r = { id: `${id}_${vp}`, vp }; try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 1500); r.shot = `shots/${r.id}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); res.rows.push(r); res.save(); console.log(r.id, r.error || 'ok');
  };
  await row('REQ-530_review_list', async () => {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 12000);
    return { text: (await page.locator('body').innerText()).slice(0, 2500), cards: await page.locator('svg').count() };
  });
  await row('REQ-530_review_list_full', async () => { await page.screenshot({ path: `${out}/shots/REQ-530_${vp}_list_full.png`, fullPage: true }); });
  await row('REQ-812_overview', async () => {
    await page.getByRole('tab', { name: /Overview/ }).click(); await settle(page, 6000);
    const vm = page.locator('[data-value-map]'); await vm.first().waitFor({ state: 'visible', timeout: 30000 }); await vm.first().scrollIntoViewIfNeeded();
    const info = await page.evaluate(() => {
      const s = document.querySelector('[data-value-map]');
      const curves = [...s.querySelectorAll('[data-tier-curve]')].map((e) => ({ dash: e.getAttribute('stroke-dasharray'), n: (e.getAttribute('d') || '').split('L').length }));
      const pts = [...s.querySelectorAll('[data-map-point]')].map((e) => ({ no: e.dataset.useCaseNo, r: +e.getAttribute('r'), cx: +e.getAttribute('cx'), cy: +e.getAttribute('cy'), valued: e.dataset.valued, label: e.getAttribute('aria-label') }));
      const leaders = [...s.querySelectorAll('[data-map-leader]')].map((e) => e.dataset.mapLeader);
      const labels = [...s.querySelectorAll('[data-map-label]')].map((e) => e.textContent);
      const texts = [...s.querySelectorAll('svg text')].map((e) => e.textContent.trim());
      const svg = s.querySelector('svg'); const bb = svg.getBoundingClientRect();
      return { curves, pts, leaders, labels, texts, svgBox: [Math.round(bb.width), Math.round(bb.height)], heading: s.innerText.slice(0, 400) };
    });
    return info;
  });
  await row('REQ-812_overview_chart_zoom', async () => { await page.locator('[data-value-map]').first().screenshot({ path: `${out}/shots/REQ-812_${vp}_chart.png` }); });
  await row('REQ-812_hover_point', async () => { await page.locator('[data-map-point]').first().hover(); await settle(page, 800); return { tip: (await page.locator('[data-value-map]').innerText()).slice(-300) }; });
  await row('REQ-530_overview_full', async () => { await page.screenshot({ path: `${out}/shots/REQ-530_${vp}_overview_full.png`, fullPage: true }); return { text: (await page.locator('body').innerText()).slice(0, 3500), svgs: await page.locator('svg').count() }; });
  await row('REQ-634_overview_documents', async () => { await page.locator('[data-overview-panel=documents]').click(); await settle(page, 4000); return { text: (await page.locator('body').innerText()).slice(0, 2500) }; });
  await row('REQ-634_build', async () => { await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000); return { text: (await page.locator('body').innerText()).slice(0, 2500), svgs: await page.locator('svg').count(), iframes: await page.locator('iframe').count() }; });
  await row('REQ-634_run', async () => { await page.goto(`${APP}/#/run`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000); return { text: (await page.locator('body').innerText()).slice(0, 2500) }; });
  await ctx.context.close();
}
await browser.close();
