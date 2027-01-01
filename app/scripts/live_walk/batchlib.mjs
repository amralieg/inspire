// Shared by the c131 batch walks (walkbatch3.mjs): verdict helpers, session and use-case discovery, the published MVP App link, and the step runner
// (one context per viewport, per-step console/4xx-5xx capture, <REQ>.png shots, REQ<TAB>PASS|FAIL<TAB>evidence TSV). Reuses walk432.findSession and rowwalk.
import { writeFileSync } from 'node:fs';
import { findSession } from './walk432.mjs';
import { checks, applyExpected } from './rowwalk.mjs';
import { args, launch, openContext, settle, results, mark, since, APP, currentToken } from './walklib.mjs';

export { checks, settle, APP, currentToken };
export const a = args();
export const trim = (s, n = 160) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const blocked = (why) => ({ ok: false, evidence: `BLOCKED: ${why}` });
export const verdict = (c, good) => ({ ok: !c.failures.length, evidence: c.failures.length ? c.failures.join('; ') : good });
export const words = (t) => String(t).split(/\s+/).filter(Boolean).length;
const state = { mvpUrl: a['mvp-app'] || '', uc: a.uc || '' };

export async function appGet(base, path) {
  const r = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${currentToken()}` }, redirect: 'manual' });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
export async function session(needs = null) { return needs ? findSession(a, needs) : (state.session ??= await findSession(a)); }
export async function reviewPage(page) { const sid = await session(); if (!sid) return false; await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 1500); return true; }
export const UC_ROW = '[data-use-case-id], [data-row-key]';
export const ucIdOf = (ids) => (ids || []).find((x) => /^[A-Za-z0-9_-]+$/.test(x)) || '';
export const ucRowOf = (uc) => `[data-use-case-id="${uc}"], [data-row-key="${uc}"]`;
export async function useCase(page) {
  if (state.uc) return state.uc;
  if (!(await reviewPage(page))) return '';
  await page.locator(UC_ROW).first().waitFor({ timeout: 60000 }).catch(() => {});
  const ids = await page.locator(UC_ROW).evaluateAll((l) => l.map((e) => e.getAttribute('data-use-case-id') || e.getAttribute('data-row-key') || ''));
  state.uc = ucIdOf(ids);
  return state.uc;
}
export async function mvpUrl(page) {
  if (state.mvpUrl) return state.mvpUrl;
  const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return '';
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  state.mvpUrl = (await page.locator('a:has-text("Open App")').first().getAttribute('href', { timeout: 30000 }).catch(() => '')) || '';
  return state.mvpUrl;
}
export const noAppVerdict = (pageText) => /MVP READY/i.test(pageText)
  ? { ok: false, evidence: 'the first MVP is ready but the use case has no Open App link: it built no App (REQ-1405)' }
  : blocked(NO_MVP_BUILT);
export const NO_MVP_BUILT = 'no MVP build finished for the use case, so there is no App to judge';
export const NO_MVP = 'no published MVP App for the use case (Open App link absent; MVP run still building or failed)';
export async function mvpPage(page, hash = '') {
  const url = await mvpUrl(page); if (!url) return '';
  await page.goto(url.replace(/#.*$/, '').replace(/\/$/, '') + '/' + hash, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => document.querySelector('.fbar, .list-tools, [data-switcher], [data-mode-switch], main.main'), null, { timeout: 60000 }).catch(() => {});
  await settle(page, 2500); return url;
}

export async function runSteps(STEPS, { name, defaultVps = ['desktop', 'laptop'], reqFirst = false }) {
  const only = a.only ? new Set(String(a.only).split(',')) : null;
  const res = results(a.out, { walk: name });
  const browser = await launch();
  const verdicts = new Map();
  for (const s of STEPS.filter((x) => !only || only.has(x.req))) {
    for (const vp of s.vps || defaultVps) {
      const { context, page, log } = await openContext(browser, { viewport: vp, theme: s.theme || 'light' });
      const m = mark(log); const row = { id: `${s.req}_${vp}`, req: s.req, viewport: vp };
      let out;
      try { out = await s.fn({ page, vp }); } catch (e) { out = { ok: false, evidence: `step threw: ${trim(e.message, 200)}` }; }
      const seen = applyExpected(since(log, m), s.expectedBad || []);
      const noise = [...seen.consoleErrors.map((x) => `console: ${x.slice(0, 90)}`), ...seen.pageErrors.map((x) => `page: ${x.slice(0, 90)}`), ...seen.badResponses.map((x) => `http: ${x}`)];
      const ok = !!out.ok && !noise.length;
      row.rag = ok ? 'PASS' : 'FAIL'; row.evidence = trim(`${out.evidence}${noise.length ? ` | ${noise.slice(0, 3).join('; ')}` : ''}`, 400);
      await page.screenshot({ path: `${a.out}/shots/${s.req.replace(/[^\w.-]/g, '_')}${vp === 'laptop' ? '_1280' : ''}.png` }).catch(() => {});
      console.log(reqFirst ? `${s.req} ${row.rag} ${row.evidence} [${vp}]` : `${row.rag} ${row.id} ${row.evidence}`);
      res.rows.push(row); res.save();
      if (!verdicts.has(s.req)) verdicts.set(s.req, []);
      verdicts.get(s.req).push({ vp, ok, evidence: row.evidence });
      await context.close();
    }
  }
  await browser.close();
  const lines = [...verdicts].map(([req, v]) => `${req}\t${v.every((x) => x.ok) ? 'PASS' : 'FAIL'}\t${v.map((x) => `${x.vp}: ${x.evidence}`).join(' || ').replace(/\t/g, ' ')}`);
  writeFileSync(`${a.out}/${name}_result.tsv`, `REQ\tresult\tevidence\n${lines.join('\n')}\n`);
  for (const [req, v] of verdicts) console.log(`${req} ${v.every((x) => x.ok) ? 'PASS' : 'FAIL'} ${v.map((x) => `${x.vp}: ${x.evidence}`).join(' || ')}`);
  const pass = [...verdicts.values()].filter((v) => v.every((x) => x.ok)).length;
  console.log(`${name.toUpperCase()} ${pass}/${verdicts.size} PASS`);
  process.exit(pass === verdicts.size ? 0 : 1);
}
