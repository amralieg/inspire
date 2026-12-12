// Shared helpers for the serverless walks. The App token comes from WALK_TOKEN (walk SP, minted in the job); never logged.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  wide: { width: 2560, height: 1440 },
  laptop: { width: 1280, height: 800 },
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
export const THEMES = ['light', 'dark'];

export function args(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const next = argv[i + 1];
    out[argv[i].slice(2)] = next !== undefined && !next.startsWith('--') ? (i++, next) : true;
  }
  return out;
}

export const APP = (process.env.WALK_APP || '').replace(/\/$/, '');
const TOKEN = process.env.WALK_TOKEN || '';
// The token lives 1 h; walk_job.py re-mints it into WALK_TOKEN_FILE every 20 min, so read it per use (c63 seedfix).
const curToken = () => { try { return process.env.WALK_TOKEN_FILE ? readFileSync(process.env.WALK_TOKEN_FILE, 'utf8').trim() || TOKEN : TOKEN; } catch { return TOKEN; } };
const seen = new Set(TOKEN ? [TOKEN] : []);
const scrub = (s) => { const t = curToken(); if (t) seen.add(t); let o = String(s); for (const k of seen) o = o.split(k).join('***'); return o; };

export async function launch() {
  if (!APP || !TOKEN) throw new Error('WALK_APP and WALK_TOKEN must be set');
  return chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
}

// One browser context per viewport x theme. Records console errors, page errors and every 4xx/5xx of the App host.
export async function openContext(browser, { viewport = 'desktop', theme = 'light' } = {}) {
  const vp = VIEWPORTS[viewport];
  const appHost = new URL(APP).host;
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1,
    colorScheme: theme,
    extraHTTPHeaders: { Authorization: `Bearer ${curToken()}` },
  });
  setInterval(() => context.setExtraHTTPHeaders({ Authorization: `Bearer ${curToken()}` }).catch(() => {}), Number(process.env.WALK_TOKEN_POLL_MS) || 300000).unref();
  await context.addInitScript((t) => { try { localStorage.setItem('inspire_theme', t); } catch (e) { /* storage blocked */ } }, theme);
  const log = { consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [], badResponseBodies: [] };
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(scrub(m.text()).slice(0, 400)); });
  page.on('pageerror', (e) => log.pageErrors.push(scrub(e.message).slice(0, 400)));
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.host === appHost && r.status() >= 400) {
      log.badResponses.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
      // c49: keep the first 200 chars of each 4xx/5xx body (scrubbed) so a red row carries its reason; the slot is reserved now so marks stay ordered
      const i = log.badResponseBodies.push(`${r.status()} ${r.request().method()} ${u.pathname}: (body pending)`) - 1;
      r.text().then((t) => { log.badResponseBodies[i] = `${r.status()} ${r.request().method()} ${u.pathname}: ${scrub(t).slice(0, 200)}`; }).catch(() => {});
    }
  });
  page.on('requestfailed', (r) => {
    const u = new URL(r.url());
    // 'requestfailed' passes a Request (not a Response): r.method(), not r.request().method() (c49, from state/c47-deploywalk 051908b)
    if (u.host === appHost) log.failedRequests.push(`${r.method()} ${u.pathname} ${r.failure()?.errorText}`);
  });
  return { context, page, log, viewport, theme };
}

// Log entries since mark (so each row only owns the errors it caused).
export function mark(log) {
  return Object.fromEntries(Object.entries(log).map(([k, v]) => [k, v.length]));
}
export function since(log, m) {
  return Object.fromEntries(Object.entries(log).map(([k, v]) => [k, v.slice(m[k] || 0)]));
}

export async function settle(page, ms = 1500) {
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(ms);
}

export function results(out, meta) {
  mkdirSync(`${out}/shots`, { recursive: true });
  const r = { ...meta, app: APP, started: new Date().toISOString(), rows: [] };
  r.save = () => { r.finished = new Date().toISOString(); const { save, ...rest } = r; writeFileSync(`${out}/results.json`, JSON.stringify(rest, null, 1)); };
  return r;
}

export const RAG = { PASS: '🟢', FAIL: '🔴', AMBER: '🟡', 'NOT-RUN': '⚫' };
