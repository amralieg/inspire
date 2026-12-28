// walkW: REQ-657 order, REQ-812 / REQ-530 value map (bubble area, leader labels, tick spacing) on the installed App.
// Usage: --session <id> --expect <assetA,assetB> (the build's dist/index.html assets)
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session;
const expect = String(a.expect || '').split(',').filter(Boolean);
const res = results(out, { walk: 'walkW', session, expect });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

const geometry = () => {
  const q = (s, r = document) => [...r.querySelectorAll(s)];
  const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map((n) => Math.round(n * 10) / 10); };
  const hit = (p, o) => p[0] < o[2] && o[0] < p[2] && p[1] < o[3] && o[1] < p[3];
  const vm = document.querySelector('[data-value-map]');
  const sum = document.querySelector('[data-executive-summary]');
  const tiles = document.querySelector('section[aria-label="Figures of this run"]');
  const mvp = document.querySelector('[data-mvp-tiles]') || null;
  const top = (e) => (e ? Math.round(e.getBoundingClientRect().top + scrollY) : null);
  const order = { summary: top(sum), tiles: top(tiles), mvpTiles: top(mvp), valueMap: top(vm) };
  if (!vm) return { order, found: false };
  const svg = vm.querySelector('svg');
  const vb = svg.viewBox.baseVal; const sc = svg.getBoundingClientRect().width / vb.width;
  const circles = q('circle[data-map-point]', vm).map((c) => ({ no: c.dataset.useCaseNo, valued: c.dataset.valued === 'true', r: +c.getAttribute('r'), rPx: c.getBoundingClientRect().width / 2, box: box(c), label: c.getAttribute('aria-label') }));
  const labels = q('text[data-map-label]', vm).map((t) => ({ no: t.dataset.mapLabel, text: t.textContent, box: box(t) }));
  const leaders = q('line[data-map-leader]', vm).map((l) => l.dataset.mapLeader);
  let labelLabel = 0, labelBubble = 0; const bad = [];
  labels.forEach((l, i) => {
    circles.forEach((c) => { if (hit(l.box, c.box)) { labelBubble++; bad.push(`${l.text} on bubble ${c.no}`); } });
    labels.slice(i + 1).forEach((o) => { if (hit(l.box, o.box)) { labelLabel++; bad.push(`${l.text} overlaps ${o.text}`); } });
  });
  // ticks: numeric <text> elements below the plot (largest y among numeric single texts, text-anchor middle)
  const nums = q('text', vm).filter((t) => /^\d+(\.\d+)?$/.test(t.textContent.trim()) && t.getAttribute('text-anchor') === 'middle' && !t.dataset.mapLabel);
  const maxY = Math.max(...nums.map((t) => +t.getAttribute('y')));
  const ticks = nums.filter((t) => +t.getAttribute('y') === maxY).map((t) => ({ v: t.textContent.trim(), x: +t.getAttribute('x'), box: box(t) })).sort((p, o) => p.x - o.x);
  const gaps = ticks.slice(1).map((t, i) => Math.round((t.x - ticks[i].x) * sc * 10) / 10);
  const tickOverlap = ticks.slice(1).filter((t, i) => hit(t.box, ticks[i].box)).length;
  const text = vm.innerText.slice(0, 300);
  return { order, found: true, scale: sc, vb: [vb.width, vb.height], circles, labels, leaders, labelLabel, labelBubble, bad, ticks: ticks.map((t) => t.v), gaps, tickOverlap, text, tileSelectors: { mvp: !!mvp } };
};

const parseMoney = (s) => { const m = /\$?([\d.,]+)\s*([KMB])?/i.exec(s || ''); if (!m) return null; return parseFloat(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1); };

async function install(viewport) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); const { page, log } = ctx;
  const row = { id: `INSTALL_${viewport}`, viewport };
  try {
    const d = await page.goto(`${APP}/api/defaults`, { waitUntil: 'domcontentloaded' });
    row.defaultsStatus = d.status(); const j = JSON.parse(await d.text());
    row.defaults = { envSkipsSetupWizard: j.envSkipsSetupWizard, agentVersion: j.agentVersion };
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    row.hashMatchesBuild = expect.length > 0 && expect.every((x) => row.assets.includes(x));
    row.shot = `shots/INSTALL_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` });
    row.text = (await page.locator('body').innerText()).slice(0, 200);
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  row.rag = !row.error && row.defaults?.envSkipsSetupWizard === true && row.hashMatchesBuild && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(row); res.save(); note(`${row.rag} ${row.id} ${JSON.stringify(row.defaults)} assets=${row.assets} hash=${row.hashMatchesBuild} bad=${log.badResponses}`);
  await ctx.context.close();
}

async function results1(viewport) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); const { page, log } = ctx;
  const jsons = [];
  page.on('response', async (r) => { try { if ((r.headers()['content-type'] || '').includes('json') && new URL(r.url()).host === new URL(APP).host) { const t = await r.text(); if (/"amount"\s*:/.test(t) && /use_cases/.test(t)) jsons.push({ url: new URL(r.url()).pathname, t }); } } catch (e) { /* ignore */ } });
  const m0 = mark(log); const out1 = { viewport };
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 3000);
    await page.locator('[data-value-map]').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-value-map]').first().scrollIntoViewIfNeeded(); await settle(page, 1000);
    out1.g = await page.evaluate(geometry);
    out1.url = page.url().replace(APP, '');
    // screenshots by row id
    await page.evaluate(() => scrollTo(0, 0)); await settle(page, 500);
    out1.shot657 = `shots/REQ-657_${viewport}.png`; await page.screenshot({ path: `${out}/${out1.shot657}`, fullPage: true });
    const vm = page.locator('[data-value-map]').first();
    out1.shot812 = `shots/REQ-812_${viewport}.png`; await vm.screenshot({ path: `${out}/${out1.shot812}` });
    out1.shot530 = `shots/REQ-530_${viewport}.png`; await vm.screenshot({ path: `${out}/${out1.shot530}` });
    // one hover to show the tooltip
    out1.jsonUrls = jsons.map((j) => j.url);
    const g = out1.g;
    // values: prefer API json (use_cases[id].amount); fall back to the aria-label money text
    let apiVals = null;
    for (const j of jsons) { try { const o = JSON.parse(j.t); const find = (x) => { if (x && typeof x === 'object') { if (x.use_cases && typeof x.use_cases === 'object' && !Array.isArray(x.use_cases) && Object.values(x.use_cases).some((v) => v && 'amount' in v)) return x.use_cases; for (const v of Object.values(x)) { const f = find(v); if (f) return f; } } return null; }; const f = find(o); if (f) { apiVals = f; break; } } catch (e) { /* skip */ } }
    out1.apiVals = apiVals ? Object.keys(apiVals).length : 0;
    const val = (c) => { if (apiVals) { const e = apiVals[c.no] || Object.entries(apiVals).find(([k]) => k.endsWith(String(c.no).slice(-5)))?.[1]; if (e && Number(e.amount) > 0) return Number(e.amount); } const mm = /, ([^,]*) a year,/.exec(c.label || ''); return mm ? parseMoney(mm[1]) : null; };
    const valued = g.circles.filter((c) => c.valued).map((c) => ({ no: c.no, r: c.r, rPx: c.rPx, v: val(c) })).filter((c) => c.v > 0);
    out1.valued = valued; out1.nCircles = g.circles.length;
    if (valued.length >= 2) {
      const mx = valued.reduce((p, c) => (c.v > p.v ? c : p));
      out1.ratios = valued.map((c) => ({ no: c.no, v: c.v, rOverRmax: +(c.r / mx.r).toFixed(3), sqrtRatio: +Math.sqrt(c.v / mx.v).toFixed(3), areaRatio: +((c.r * c.r) / (mx.r * mx.r)).toFixed(3), valueRatio: +(c.v / mx.v).toFixed(3) }));
      out1.maxAbsDevRadius = +Math.max(...out1.ratios.map((x) => Math.abs(x.rOverRmax - x.sqrtRatio))).toFixed(3);
      out1.monotone = valued.every((c, i) => valued.every((o, k) => i === k || (c.v === o.v) || ((c.v > o.v) === (c.r > o.r) || c.r === o.r)));
      const rs = [...new Set(valued.map((c) => c.r))]; out1.distinctRadii = rs.length;
    }
  } catch (e) { out1.error = String(e.message).split('\n')[0].slice(0, 400); }
  Object.assign(out1, since(log, m0));
  res.rows.push({ id: `RESULTS_${viewport}`, ...out1 }); res.save();
  note(`RESULTS ${viewport} err=${out1.error || ''} order=${JSON.stringify(out1.g?.order)} circles=${out1.nCircles} labelLabel=${out1.g?.labelLabel} labelBubble=${out1.g?.labelBubble} ticks=${out1.g?.ticks} gaps=${out1.g?.gaps} maxDev=${out1.maxAbsDevRadius} bad=${out1.badResponses} con=${out1.consoleErrors?.length}`);
  await ctx.context.close();
}

await install('desktop'); await install('laptop');
await results1('desktop'); await results1('laptop');
res.save(); await browser.close();
