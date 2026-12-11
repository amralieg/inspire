// REQ-STALE-TAB: stale-tab click after a long build wait. ONE browser context, ONE tab, never reloaded before the click.
// Home > Get Started > Open run > 04 Build, then the tab sits idle (no clicks, no fetches of ours) for --wait minutes, then the first
// nav[aria-label="Use cases"] button is clicked with the same 20 s timeout the harness uses (cujc_buildlife_testlane toMvp).
// FAILS (rag FAIL) when that click times out or throws without a reload. If it fails, a second row reloads the page and clicks again
// (diagnostic only: tells "reload needed" apart from "still broken"), and the first row keeps the cause evidence.
// Passive evidence all along: 4xx/5xx, failed requests, websocket open/close, navigations, console and page errors, each with minute stamps.
// Args: --wait MIN (default 62) [--mvp "<use case title>" (default: first use case in the nav)]
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out || process.env.WALK_OUT || '.';
const waitMin = Number(a.wait || 62); const mvp = String(a.mvp || '');
const res = results(out, { walk: 'cujc-staletab', waitMin, mvp });
const t0 = Date.now(); const min = () => ((Date.now() - t0) / 60000).toFixed(1);
const note = (m) => { const l = `[+${min()}m ${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page, log } = ctx;
const events = [];
const ev = (m) => { events.push(`+${min()}m ${m}`); note(m); };
page.on('websocket', (ws) => { ev(`websocket open ${new URL(ws.url()).pathname}`); ws.on('close', () => ev(`websocket CLOSED ${new URL(ws.url()).pathname}`)); });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) ev(`navigated ${f.url().replace(APP, '')}`); });
page.on('response', (r) => { const s = r.status(); if (new URL(r.url()).host === new URL(APP).host && (s >= 300 && s < 400 || s >= 400)) ev(`HTTP ${s} ${r.request().method()} ${new URL(r.url()).pathname}`); });
let nReq = 0; page.on('request', () => { nReq++; });

async function snap(id) { await page.screenshot({ path: `${out}/shots/${id}.png` }).catch(() => {}); return `shots/${id}.png`; }
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport: 'desktop', theme: 'light' };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = await snap(id); Object.assign(r, since(log, m)); r.url = page.url().replace(APP, '');
  r.rag = r.error ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${r.error || r.detail || ''}`); return r;
}
const nav = () => page.locator('nav[aria-label="Use cases"] button');
const target = () => (mvp ? page.locator('nav[aria-label="Use cases"] button', { hasText: mvp }) : nav()).first();

try {
  await row('S01_open_build', 'Home > Get Started > Open run > 04 Build (the tab that will wait)', async () => {
    await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const n = await page.getByRole('button', { name: /^Open run / }).count();
    let found = false;
    for (let i = 0; i < n && !found; i++) {
      if (!/#\/start/.test(page.url())) { await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000); }
      await page.getByRole('button', { name: /^Open run / }).nth(i).click({ timeout: 8000 }).catch(() => {}); await settle(page, 3000);
      await page.getByRole('button', { name: /^04 Build$/ }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 3000);
      if (await nav().first().waitFor({ timeout: 6000 }).then(() => true, () => false)) found = true;
      else note(`run ${i} of ${n}: no Use cases nav (${page.url().replace(APP, '')})`);
    }
    if (!found) throw new Error(`no run with a Use cases nav on the Build page (${n} Open run buttons)`);
    return { detail: `nav has ${await nav().count()} use cases` };
  });
  if (res.rows[0].rag !== 'PASS') throw new Error('could not reach the Build page; no wait done');
  const waitStart = Date.now(); const reqAtStart = nReq;
  ev(`idle wait ${waitMin} min starts (tab not touched; passive listeners only)`);
  while (Date.now() - waitStart < waitMin * 60000) await new Promise((r) => setTimeout(r, 60000));
  ev(`idle wait over; requests during wait ${nReq - reqAtStart}`);

  const first = await row('S02_click_same_tab', `click the use case after ${waitMin} min in the same tab, NO reload (FAILS on timeout)`, async () => {
    const t = target(); const cnt = await t.count();
    const probe = await page.evaluate(() => {
      const b = document.querySelector('nav[aria-label="Use cases"] button'); if (!b) return { navButton: false, body: document.body.innerText.slice(0, 200) };
      const rc = b.getBoundingClientRect(); const top = document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2);
      return { navButton: true, rect: [rc.x, rc.y, rc.width, rc.height].map(Math.round), topElementIsButton: !!top && b.contains(top), topElement: top ? `${top.tagName}.${String(top.className).slice(0, 60)}` : null, hidden: document.hidden, visibility: document.visibilityState };
    }).catch((e) => ({ probeError: e.message.slice(0, 100) }));
    note('pre-click probe ' + JSON.stringify(probe));
    const t1 = Date.now();
    try { await t.click({ timeout: 20000 }); } catch (e) { return { detail: `probe ${JSON.stringify(probe)} count ${cnt}`, probe, error: `click failed after ${Date.now() - t1} ms: ${String(e.message).split('\n')[0]}` }; }
    await settle(page, 3000);
    return { detail: `clicked in ${Date.now() - t1} ms; probe ${JSON.stringify(probe)}` };
  });
  if (first.error) {
    await row('S03_reload_then_click', 'diagnostic: reload, then the same click', async () => {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('button', { name: /^04 Build$/ }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 3000);
      await target().click({ timeout: 20000 }); await settle(page, 3000);
      return { detail: 'reload fixed the click (a reload is needed)' };
    });
  }
} catch (e) { note('ABORT ' + e.message); res.rows.push({ id: 'S99_abort', rag: 'FAIL', error: e.message.slice(0, 300) }); }
res.events = events; res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
