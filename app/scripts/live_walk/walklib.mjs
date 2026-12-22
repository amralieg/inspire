// Shared helpers for the serverless walks. The App token comes from WALK_TOKEN (walk SP, minted in the job); never logged.
import { mkdirSync, writeFileSync } from 'node:fs';
import { currentToken } from './walkToken.mjs';
export { currentToken };

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 800 },
  wide: { width: 2560, height: 1440 },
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
const scrub = (s) => (TOKEN ? String(s).split(TOKEN).join('***') : String(s));

export async function launch() {
  if (!APP || !TOKEN) throw new Error('WALK_APP and WALK_TOKEN must be set');
  const { chromium } = await import('playwright'); // loaded on launch, so a fixture test can import this file without the browser package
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
    extraHTTPHeaders: { Authorization: `Bearer ${currentToken()}` },
  });
  await context.addInitScript((t) => { try { if (!localStorage.getItem('inspire_theme')) localStorage.setItem('inspire_theme', t); } catch (e) { /* storage blocked */ } }, theme);
  const log = { consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [], badBodies: [] };
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(scrub(m.text()).slice(0, 400)); });
  page.on('pageerror', (e) => log.pageErrors.push(scrub(e.message).slice(0, 400)));
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.host === appHost && r.status() >= 400) {
      const entry = `${r.status()} ${r.request().method()} ${u.pathname}`;
      log.badResponses.push(entry);
      // a refusal's own words (who was refused, which table) are the diagnosis; kept apart so the row line stays short
      r.text().then((t) => { log.badBodies.push(`${entry} :: ${scrub(t).replace(/\s+/g, ' ').slice(0, 300)}`); }).catch(() => {});
    }
  });
  page.on('requestfailed', (r) => {
    const u = new URL(r.url());
    // 'requestfailed' passes a Request (not a Response): r.method(), not r.request().method()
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

export function unpassedSteps(rows, expected = []) {
  const steps = new Map(expected.map((step) => [step, {}]));
  for (const row of rows) {
    if (!row.viewport) continue;
    const step = row.step || row.screen || String(row.id).replace(/_(desktop|laptop|wide)(_(light|dark))?$/, '');
    const seen = steps.get(step) || {};
    seen[row.viewport] = seen[row.viewport] === 'PASS' && row.rag !== 'PASS' ? seen[row.viewport] : (row.rag || 'NOT-RUN');
    steps.set(step, seen);
  }
  const out = [];
  for (const [step, seen] of steps) for (const viewport of ['desktop', 'laptop']) if (seen[viewport] !== 'PASS') out.push({ step, viewport, rag: seen[viewport] || 'NOT-RUN' });
  return out;
}

export function results(out, meta) {
  mkdirSync(`${out}/shots`, { recursive: true });
  const r = { ...meta, app: APP, started: new Date().toISOString(), rows: [] };
  r.save = () => { r.finished = new Date().toISOString(); r.unpassed = unpassedSteps(r.rows, r.steps || []); if (r.unpassed.length) console.error(`${r.unpassed.length} walk step views not passed: ` + r.unpassed.map((u) => `${u.step} ${u.viewport} ${u.rag}`).join(', ')); const { save, ...rest } = r; writeFileSync(`${out}/results.json`, JSON.stringify(rest, null, 1)); };
  return r;
}

export const RAG = { PASS: '🟢', FAIL: '🔴', AMBER: '🟡', 'NOT-RUN': '⚫' };
