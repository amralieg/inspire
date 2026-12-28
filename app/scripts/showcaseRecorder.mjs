import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { SHOWCASE_BUTTON } from '../frontend/src/lib/showcase.js';
import { APP_TABS } from '../frontend/src/lib/tabs.js';
import { RUN_BACK } from '../frontend/src/lib/runPages.js';
import { CUSTOM, DEFAULT_PERIOD, PERIODS, periodBody } from '../agent/agent/app_shell/web/src/mywork.js';

const require = createRequire(import.meta.url);
const { SHOWCASE_GENIE_ASK, SHOWCASE_HEADER, SHOWCASE_READ_ONLY, showcaseCanRead } = require('../backend/lib/showcase.js');
const { demoView } = require('../backend/lib/showcaseRecord.js');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2',
};
const REAL_KEYS = ['inspire_database', 'warehouse_id'];
const GENIE_WAIT_MS = 180000;
export const SHOWN_WAIT_MS = 20000;
export const VIEW_PANELS = { notebook: ['Settings', 'Target KPI'], job: ['Build and job', 'Run and schedule', 'History'], alert: ['Alerts of this use case'] };
export const BUILD_PANELS = Object.values(VIEW_PANELS).flat();

export async function shown(locator, timeout = SHOWN_WAIT_MS) {
  try {
    await locator.first().waitFor({ state: 'attached', timeout });
    return true;
  } catch (e) {
    if (e && e.name === 'TimeoutError') return false;
    throw e;
  }
}

export async function idle(page, timeout = SHOWN_WAIT_MS) {
  await page.locator('[aria-busy="true"]').first().waitFor({ state: 'detached', timeout });
}

export const READ_QUIET_MS = 300;
const SETTLE_FLOOR_MS = 100;
const WATCHED = new WeakMap();

function countReads() {
  if (window.__inspireReadsCounted) return;
  window.__inspireReadsCounted = true;
  window.__inspireRead('fresh');
  const real = window.fetch;
  window.fetch = function counted(input, init) {
    let at;
    try {
      at = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, window.location.href);
    } catch {
      return real.call(this, input, init);
    }
    if (!at.pathname.includes('/api/')) return real.call(this, input, init);
    window.__inspirePending = (window.__inspirePending || 0) + 1;
    window.__inspireRead('start');
    const over = () => { window.__inspirePending -= 1; window.__inspireRead('end'); };
    let sent;
    try {
      sent = Promise.resolve(real.call(this, input, init));
    } catch (e) {
      over();
      throw e;
    }
    sent.then(over, over);
    return sent;
  };
}

async function watchReads(page) {
  if (WATCHED.has(page)) return WATCHED.get(page);
  const state = { calls: 0, inflight: 0, last: Date.now(), waiters: [], byFrame: new Map(), open: new Set() };
  const recount = () => { state.calls = [...state.byFrame.values()].reduce((a, b) => a + b, 0); };
  const moved = () => {
    state.last = Date.now();
    if (state.calls === 0 && state.inflight === 0) for (const wake of state.waiters.splice(0)) wake();
  };
  const ready = (async () => {
    await page.exposeBinding('__inspireRead', (source, step) => {
      const n = step === 'fresh' ? 0 : (state.byFrame.get(source.frame) || 0) + (step === 'start' ? 1 : -1);
      state.byFrame.set(source.frame, Math.max(0, n));
      recount();
      moved();
    });
    await page.addInitScript(countReads);
    await Promise.all(page.frames().map((frame) => frame.evaluate(countReads).catch(() => undefined)));
  })();
  const mine = (request) => new URL(request.url()).pathname.includes('/api/');
  const gone = (r) => {
    try {
      return r.frame().isDetached();
    } catch {
      return true;
    }
  };
  const count = () => {
    if (state.inflight === state.open.size) return;
    state.inflight = state.open.size;
    moved();
  };
  page.on('request', (r) => { if (mine(r)) { state.open.add(r); count(); } });
  const done = (r) => { if (state.open.delete(r)) count(); };
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  const forget = (frame) => {
    state.byFrame.delete(frame);
    for (const r of state.open) if (gone(r)) state.open.delete(r);
    recount();
    count();
  };
  page.on('framedetached', forget);
  const watched = { state, ready, prune: () => forget(null) };
  WATCHED.set(page, watched);
  return watched;
}

export function apiWatch(page) {
  const watching = watchReads(page);
  const quietFor = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  const drained = (state, ms) => {
    if (state.calls === 0 && state.inflight === 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), ms);
      state.waiters.push(() => { clearTimeout(timer); resolve(true); });
    });
  };
  const busyFrame = async () => {
    for (const frame of page.frames()) {
      if (await frame.locator('[aria-busy="true"]').count().catch(() => 0)) return frame;
    }
    return null;
  };
  const onItsWay = async () => {
    for (const frame of page.frames()) {
      if (await frame.evaluate(() => window.__inspirePending || 0).catch(() => 0)) return true;
    }
    return false;
  };
  const painted = () => page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); })).catch(() => undefined);
  return async ({ quiet = READ_QUIET_MS, max = 90000 } = {}) => {
    const { state, ready, prune } = await watching;
    await ready;
    prune();
    const began = Date.now();
    const end = began + max;
    while (Date.now() < end) {
      if (!(await drained(state, end - Date.now()))) return false;
      const busy = await busyFrame();
      if (busy) {
        await busy.locator('[aria-busy="true"]').first().waitFor({ state: 'detached', timeout: Math.max(1, end - Date.now()) }).catch(() => undefined);
        continue;
      }
      await painted();
      const still = Math.max(quiet - (Date.now() - state.last), SETTLE_FLOOR_MS - (Date.now() - began));
      if (still > 0) {
        await quietFor(Math.min(still, end - Date.now()));
        continue;
      }
      if (state.calls === 0 && state.inflight === 0 && !(await onItsWay())) return true;
    }
    return false;
  };
}

const parsed = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export async function keepToOrigins(context, origins, refused) {
  await context.route((u) => !origins.has(u.origin), (route) => {
    refused.push(route.request().url());
    return route.abort('internetdisconnected');
  });
}

function initiatorText(initiator) {
  if (!initiator) return '';
  const frame = initiator.stack && Array.isArray(initiator.stack.callFrames) ? initiator.stack.callFrames[0] : null;
  if (frame) return `${initiator.type} ${frame.url}:${frame.lineNumber + 1}`;
  return `${initiator.type}${initiator.url ? ` ${initiator.url}` : ''}${Number.isInteger(initiator.lineNumber) ? `:${initiator.lineNumber + 1}` : ''}`;
}

export async function watchOffline(context, origins) {
  const found = { outside: [], pageErrors: [], consoleErrors: [], blocked: [] };
  const initiators = new Map();
  let where = 'start';
  const attached = new WeakMap();
  const attach = async (page) => {
    page.on('pageerror', (e) => found.pageErrors.push({ page: where, error: String(e.message).split('\n')[0].slice(0, 300) }));
    page.on('console', (m) => { if (m.type() === 'error') found.consoleErrors.push({ page: where, error: m.text().slice(0, 300) }); });
    const cdp = await context.newCDPSession(page).catch(() => null);
    if (!cdp) return;
    cdp.on('Network.requestWillBeSent', (e) => { if (!initiators.has(e.request.url)) initiators.set(e.request.url, initiatorText(e.initiator)); });
    await cdp.send('Network.enable').catch(() => null);
  };
  const watch = (page) => {
    if (!attached.has(page)) attached.set(page, attach(page));
    return attached.get(page);
  };
  context.on('page', (page) => { watch(page); });
  const open = context.newPage.bind(context);
  context.newPage = async (...args) => {
    const page = await open(...args);
    await watch(page);
    return page;
  };
  await keepToOrigins(context, origins, { push: (url) => found.outside.push({ page: where, url }) });
  return {
    found,
    at: (label) => { where = label; },
    report: () => ({
      ...found,
      outside: found.outside.map((o) => {
        const u = new URL(o.url);
        return { page: o.page, host: u.host, path: u.pathname, initiator: initiators.get(o.url) || '' };
      }),
    }),
  };
}

export async function readOnlyInspire(page, origin, blocked, reads = new Set()) {
  await page.route((u) => u.origin === origin && u.pathname.startsWith('/api/'), (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const key = `${request.method()} ${pathname}`;
    const read = reads.has(key) || (showcaseCanRead(request.method(), pathname) && key !== SHOWCASE_GENIE_ASK);
    if (!read) return refuse(route, blocked, request.method(), pathname);
    return route.continue();
  });
}

function refuse(route, blocked, method, pathname) {
  blocked.push(`${method} ${pathname}`);
  return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: SHOWCASE_READ_ONLY, showcase: true }) });
}

const isDocumentExport = (method, url, type) => String(method).toUpperCase() === 'GET' && new URL(url).pathname === '/api/workspace/export'
  && /(pdf|officedocument|msword|ms-excel|ms-powerpoint|octet-stream|zip)/i.test(type);

async function passOn(route, exchanges, { url, headers, postData }, shape = (body) => body) {
  const request = route.request();
  const response = await route.fetch({ url, method: request.method(), headers, postData });
  const type = response.headers()['content-type'] || '';
  // REQ-560: a generated PDF, PPTX, DOCX or XLSX is binary; keep its bytes (base64), never a lossy text read of them.
  if (isDocumentExport(request.method(), url, type) && response.status() < 300) {
    const bytes = await response.body();
    exchanges.push({ method: request.method(), url: request.url(), status: response.status(), body: bytes.toString('base64'), base64: true, type });
    return route.fulfill({ response, body: bytes });
  }
  const text = await response.text();
  const plain = Boolean(type) && !/json/i.test(type);
  const got = parsed(text);
  const body = plain ? text : response.status() < 300 ? shape(got) : got;
  exchanges.push({
    method: request.method(), url: request.url(), postData: request.postData() || undefined, status: response.status(),
    body, ...(plain ? { type } : {}), ...(!plain && text !== '' && got === text ? { unparsed: true } : {}),
  });
  return route.fulfill({ response, body: plain || body === got ? text : JSON.stringify(body) });
}

function withReal(url, postData, real) {
  const target = new URL(url);
  for (const k of REAL_KEYS) if (target.searchParams.has(k)) target.searchParams.set(k, real[k]);
  if (!postData) return { url: target.toString(), postData: undefined };
  const body = parsed(postData);
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    for (const k of REAL_KEYS) if (k in body) body[k] = real[k];
    return { url: target.toString(), postData: JSON.stringify(body) };
  }
  return { url: target.toString(), postData };
}

function serveDist(route, distDir, pathname) {
  const root = path.resolve(distDir);
  const file = path.resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`);
  const found = file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(root, 'index.html');
  return route.fulfill({ status: 200, contentType: TYPES[path.extname(found)] || 'application/octet-stream', body: fs.readFileSync(found) });
}

export async function routeInspireDemo(page, { origin, distDir = '', summary, real, authHeaders = {}, exchanges, blocked, passed = () => {} }) {
  for (const k of REAL_KEYS) if (!real[k]) throw new Error(`the Inspire App has no ${k}, so the demo cannot be recorded`);
  await (await watchReads(page)).ready;
  await page.route((u) => u.origin === origin, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/showcase') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ showcases: [summary] }) });
    }
    if (url.pathname.startsWith('/api/')) {
      const { [SHOWCASE_HEADER]: demo, ...headers } = request.headers();
      if (!demo) return route.continue({ headers: { ...headers, ...authHeaders } });
      if (!showcaseCanRead(request.method(), url.pathname)) return refuse(route, blocked, request.method(), url.pathname);
      const sending = passOn(route, exchanges, { ...withReal(request.url(), request.postData(), real), headers: { ...headers, ...authHeaders } },
        (body) => demoView(request.method(), request.url(), body, summary.session_id));
      sending.then(() => passed({ path: url.pathname, error: null }), (error) => passed({ path: url.pathname, error }));
      return sending;
    }
    return distDir ? serveDist(route, distDir, url.pathname) : route.continue();
  });
}

export async function acceptMvpAgreement(page) {
  const dialog = page.locator('[data-mvp-agreement]');
  if (!(await dialog.first().waitFor({ timeout: 3000 }).then(() => true, () => false))) return false;
  await dialog.locator('[data-mvp-ack]').check();
  await dialog.locator('[data-mvp-open]').click();
  await dialog.first().waitFor({ state: 'detached' });
  return true;
}

export async function agreeToMvpApp(frame) {
  const notice = frame.locator('[data-mvp-notice]');
  if (!(await notice.first().waitFor({ timeout: 5000 }).then(() => true, () => false))) return false;
  await notice.locator('[data-mvp-ack]').check();
  await notice.locator('[data-mvp-continue]').click();
  await notice.first().waitFor({ state: 'detached', timeout: 20000 });
  return true;
}

export async function expandBuild(page) {
  const card = page.locator('[data-progress-card]');
  await card.waitFor({ timeout: 15000 });
  if (await card.getAttribute('data-progress-open') === 'false') await card.locator('[data-progress-show]').click();
  await page.locator('[data-mvp-progress]').waitFor({ timeout: 15000 });
}

export async function walkMvpViews(page, settle, visit = async () => {}) {
  if (!(await page.locator('[data-progress-card]').count())) return [];
  await settle();
  await expandBuild(page);
  const progress = page.locator('[data-mvp-progress]');
  await visit('build', progress);
  await page.keyboard.press('Escape');
  await progress.waitFor({ state: 'detached' });
  const seen = ['build'];
  const ids = await page.locator('[data-asset-tiles] [data-asset-tile]')
    .evaluateAll((tiles) => tiles.filter((tile) => tile.querySelector('[data-tile-versions]')).map((tile) => tile.dataset.assetTile));
  for (const id of ids) {
    await page.locator(`[data-asset-tile="${id}"] [data-tile-versions]`).click();
    const panel = page.locator(`[data-mvp-panel="${id}"]`);
    await panel.waitFor();
    await settle();
    await visit(id, panel);
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'detached' });
    seen.push(id);
  }
  return seen;
}

export function tabButton(page, id) {
  const { label } = APP_TABS.find((tab) => tab.id === id);
  return page.locator('header nav button').filter({ hasText: new RegExp(`${label}$`) });
}

async function openTab(page, settle, id) {
  await tabButton(page, id).click();
  await settle();
}

// REQ-560/REQ-570: Overview > Documents lists the run's output folder; View opens each generated document in place, which reads its bytes (workspace/export).
const DOCUMENT_VIEW = /^View .*\.(pdf|pptx|docx|xlsx)$/i;
export async function walkAssets(page, settle, { log = () => {} } = {}) {
  const tab = page.getByRole('tab', { name: 'Overview' }).or(page.getByRole('button', { name: 'Overview', exact: true })).first();
  if (!(await shown(tab))) return 0;
  await tab.click();
  const panel = page.locator('[data-overview-panel="documents"]');
  if (!(await shown(panel))) return 0;
  await panel.click();
  // no listed file is a result, not a hang: record-showcase.mjs refuses a walk with no documents, naming it
  if (!(await shown(page.locator('[data-doc-file]').first()))) return 0;
  await settle();
  const views = page.getByRole('button', { name: DOCUMENT_VIEW });
  const n = await views.count();
  for (let i = 0; i < n; i += 1) {
    await views.nth(i).click();
    await settle();
    await page.keyboard.press('Escape');
    await settle();
  }
  log(`Documents: viewed ${n} generated documents`);
  return n;
}

async function walkReviewRuns(page, settle) {
  await page.getByRole('button', { name: /^Refresh: change run/ }).click();
  const runs = page.getByRole('group', { name: 'Runs' }).locator('[data-run] > div > button');
  await runs.first().waitFor({ timeout: 120000 });
  await settle();
  const n = await runs.count();
  for (let i = n - 1; i >= 0; i -= 1) {
    await runs.nth(i).click();
    await settle();
    if (i > 0) await page.getByRole('button', { name: /^Refresh: change run/ }).click();
  }
  return n;
}

async function walkStart(page, settle) {
  await openTab(page, settle, 'choose');
  const rows = page.locator('main [data-run]');
  await rows.first().waitFor({ timeout: 120000 });
  await settle();
  const rowCount = await rows.count();
  let q = 0;
  for (let i = 0; i < rowCount; i += 1) {
    const row = rows.nth(i);
    const more = row.getByRole('button', { name: /^More for / });
    await more.click();
    const open = page.getByRole('menuitem', { name: 'Quick view', exact: true });
    if (!(await open.count()) || (await open.getAttribute('aria-disabled')) === 'true') {
      await page.keyboard.press('Escape');
      continue;
    }
    q += 1;
    await open.click();
    await settle();
    await more.click();
    await page.getByRole('menuitem', { name: 'Hide quick view', exact: true }).click();
    await settle();
  }
  const loading = page.locator('main [data-portfolio] [data-card-value] [aria-label="Loading"]');
  await loading.first().waitFor({ state: 'detached', timeout: 120000 });
  const totals = await page.locator('main [data-portfolio] [data-portfolio-card]').count();
  const cards = page.locator('main button[data-portfolio-card]');
  const keys = await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-portfolio-card')));
  for (const key of keys) {
    const card = page.locator(`main button[data-portfolio-card="${key}"]`);
    const filters = (await card.getAttribute('aria-pressed')) !== null;
    await card.click();
    if (filters) {
      await page.locator(`main [data-run-filter="${key}"]`).waitFor();
      await settle();
    } else {
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
      await settle();
      await openTab(page, settle, 'choose');
      await rows.first().waitFor();
      await loading.first().waitFor({ state: 'detached' });
      await settle();
    }
  }
  return { runs: await rows.count(), quick: q, totals, cards: keys };
}

async function walkMonitor(page, settle) {
  await openTab(page, settle, 'monitor');
  await page.getByRole('heading', { name: 'Monitor', exact: true }).waitFor({ timeout: 120000 });
  await settle();
  // REQ-511: the step log is the "Every step" dialog, opened from the button beside the live feed.
  const every = page.getByRole('button', { name: /^Every step/ });
  let steps = false;
  if (await shown(every)) {
    await every.first().click();
    steps = await shown(page.getByRole('dialog', { name: 'Every step' }));
    if (steps) {
      await settle();
      await page.keyboard.press('Escape');
    }
    await settle();
  }
  const usecases = page.getByRole('button', { name: 'Show the use cases' });
  if (await usecases.count()) {
    await usecases.click();
    await settle();
  }
  return { steps };
}

export async function walkRun(page, settle, onPage = null) {
  await openTab(page, settle, 'run');
  const list = page.locator('[data-run-page-root]');
  await list.waitFor({ timeout: 120000 });
  await settle();
  const pages = page.locator('[data-run-page]');
  const n = await pages.count();
  for (let i = 0; i < n; i += 1) {
    await pages.nth(i).click();
    await settle();
    if (onPage) await onPage(i);
    if (!(await page.locator('[data-run-full]').count())) continue;
    const toggle = page.locator('[data-run-control-toggle]');
    if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
    await page.getByRole('button', { name: RUN_BACK, exact: true }).click();
    await list.waitFor({ timeout: 120000 });
    await settle();
  }
  return n;
}

export async function openShowcase(page) {
  const demo = page.getByRole('button', { name: SHOWCASE_BUTTON, exact: true });
  const landing = page.locator('[data-landing-actions]');
  await landing.or(demo).first().waitFor({ timeout: 120000 });
  if (await landing.count()) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await demo.first().waitFor({ timeout: 120000 });
    await page.waitForLoadState('networkidle', { timeout: 120000 }).catch(() => null);
  }
  await demo.first().click();
}

// REQ-AUD-01 (D-C49-04): the Review list opens on a shortlist of 20; the walk visits every use case, so it opens the full list first.
async function showAllUseCases(page) {
  const showAll = page.getByRole('button', { name: /^Show all \d+$/ });
  if (await showAll.count()) { await showAll.click(); await page.getByRole('button', { name: 'Show the top 20' }).waitFor(); }
}

export const WALK_PARTS = ['review', 'build', 'run', 'start', 'monitor'];

export async function walkInspireDemo(page, { settle, log = () => {}, mvps = true, parts = WALK_PARTS, useCases = [0, Infinity] }) {
  const doing = new Set(parts);
  await openShowcase(page);
  const list = page.getByRole('region', { name: 'Use case list' });
  // REQ-511: the Review list is rows; a row click opens the reader (the full card), so a row is the unit the walk visits.
  const cards = list.locator('[data-use-case-row]');
  await cards.first().waitFor({ timeout: 180000 });
  await settle();
  let runs = null;
  let n = null;
  let reviewed = null;
  let assets = null;
  if (doing.has('review')) {
    runs = await walkReviewRuns(page, settle);
    log(`Review: opened ${runs} run cards`);
    await cards.first().waitFor({ timeout: 180000 });
    await showAllUseCases(page);
    n = await cards.count();
    let opened = 0;
    for (let i = Math.max(0, useCases[0]); i < Math.min(n, useCases[1]); i += 1) {
      await cards.nth(i).locator('[data-row-name]').click();
      const reader = page.locator('[data-review-reader]');
      await reader.waitFor({ timeout: 60000 });
      await settle();
      await reader.getByRole('button', { name: 'Close' }).first().click();
      await reader.waitFor({ state: 'detached', timeout: 60000 });
      opened += 1;
    }
    reviewed = opened;
    log(`Review: opened ${opened} of ${n} use cases`);
    assets = await walkAssets(page, settle, { log });
    const back = page.getByRole('tab', { name: 'Use cases' }).or(page.getByRole('button', { name: 'Use cases', exact: true })).first();
    if (assets !== null && (await back.count())) {
      await back.click();
      await settle();
    }
  }
  const build = [];
  let listed = null;
  if (doing.has('build')) {
    await showAllUseCases(page);
    const open = list.getByRole('button', { name: 'Open MVP' });
    if (mvps ? await shown(open) : await open.count()) { await open.first().click(); await acceptMvpAgreement(page); }
    else if (mvps) throw new Error('the demo session has no MVP on the Review page');
    else await tabButton(page, 'implement').click();
    const rail = page.locator('nav[aria-label="Use cases"] section button');
    await rail.first().waitFor({ timeout: 120000 });
    await settle();
    const m = await rail.count();
    listed = m;
    for (let i = Math.max(0, useCases[0]); i < Math.min(m, useCases[1]); i += 1) {
      await rail.nth(i).click();
      await settle();
      const name = (await page.locator('[data-pinned-name] h2').textContent()).trim();
      const panels = new Set();
      const tabs = await walkMvpViews(page, settle, async (id) => {
        for (const region of VIEW_PANELS[id] || []) await shown(page.getByRole('region', { name: region, exact: true }));
        for (const region of BUILD_PANELS) if (await page.getByRole('region', { name: region, exact: true }).count()) panels.add(region);
      });
      if (tabs.length) log(`Build: ${name}: ${tabs.join(', ')}${panels.size ? `; panels ${[...panels].join(', ')}` : ''}`);
      build.push({ name, tabs, panels: [...panels] });
      const details = page.getByRole('button', { name: 'Use case details' });
      if (await details.count()) {
        await details.first().click();
        await settle();
        await page.keyboard.press('Escape');
        await settle();
      }
    }
    log(`Build: opened ${build.length} of ${m} use cases`);
  }
  const run = doing.has('run') ? await walkRun(page, settle) : null;
  if (run !== null) log(`Run: opened ${run} MVP Apps`);
  const start = doing.has('start') ? await walkStart(page, settle) : null;
  if (start) log(`Start: ${start.runs} runs, ${start.quick} quick views, ${start.totals} totals, ${start.cards.length} cards${start.cards.length ? ` (${start.cards.join(', ')})` : ''}`);
  const monitor = doing.has('monitor') ? await walkMonitor(page, settle) : null;
  if (monitor) log(`Monitor: ${monitor.steps ? 'the steps of the run' : 'no steps'}`);
  return { results: n, reviewed, assets, runs, build, listed, run, start, monitor, tabs: ['results', 'implement', 'run', 'choose', 'monitor'] };
}

async function askEach(page, settle, buttons, max, log, where) {
  let asked = 0;
  for (let i = 0; i < max; i += 1) {
    const button = page.locator(buttons).nth(i);
    if (!(await button.count())) break;
    const question = (await button.innerText()).trim();
    await button.click();
    await page.waitForFunction(() => document.querySelectorAll('.msg--genie').length > 0
      && !document.querySelector('.msg--genie .g-step'), null, { timeout: GENIE_WAIT_MS });
    await settle();
    asked += 1;
    log(`${where}: Genie answered "${question.slice(0, 80)}"`);
    const fresh = page.locator('.genie .g-h button.link', { hasText: 'New chat' });
    if (await fresh.count()) {
      await fresh.click();
      await settle();
    }
  }
  return asked;
}

export function screenOf(page) {
  return page.evaluate(() => {
    const route = location.hash.split('?')[0].split('/').slice(0, 2).join('/');
    if (route.length > 2) return `${location.pathname}${route}`;
    const heading = document.querySelector('main h1, h1');
    return `${location.pathname}|${heading ? heading.textContent.trim() : ''}`;
  });
}

async function walkScreen(page, settle, { rows, questions, log, where, home, goBack = async () => {} }) {
  const views = page.locator('nav.views [role="tab"]');
  const back = async (view = -1) => {
    if ((await screenOf(page)) === home) return false;
    await goBack();
    await settle();
    if (view >= 0 && (await views.count()) > view) {
      await views.nth(view).click();
      await settle();
    }
    const now = await screenOf(page);
    if (now !== home) throw new Error(`${where}: the walk left the screen ${home} and could not return to it, it shows ${now}`);
    return true;
  };
  const v = Math.max(1, await views.count());
  for (let i = 0; i < v; i += 1) {
    if (await views.count()) {
      await views.nth(i).click();
      await settle();
      await back();
    }
    const clickable = page.locator('table.tbl tbody tr.is-click');
    const r = Math.min(rows, await clickable.count());
    for (let j = 0; j < r; j += 1) {
      await clickable.nth(j).click();
      await settle();
      await page.keyboard.press('Escape');
      await settle();
      await back((await views.count()) ? i : -1);
    }
  }
  const pickers = page.locator('.fbar button.msel');
  const p = Math.min(4, await pickers.count());
  for (let i = 0; i < p; i += 1) {
    await pickers.nth(i).click();
    const option = page.locator('.msel-pop .opt input').first();
    if (await option.count()) {
      await option.check();
      await settle();
    }
    await page.keyboard.press('Escape');
    await back();
    const clear = page.locator('.fbar button.link', { hasText: 'Clear filters' });
    if (await clear.count()) {
      await clear.click();
      await settle();
      await back();
    }
  }
  const selects = page.locator('.fbar select');
  const s = await selects.count();
  for (let i = 0; i < s; i += 1) {
    const values = await selects.nth(i).locator('option').evaluateAll((os) => os.map((o) => o.value));
    for (const value of values.filter((x) => x !== 'custom').slice(1, 4)) {
      await selects.nth(i).selectOption(value);
      await settle();
      await back();
    }
    if (values.length) {
      await selects.nth(i).selectOption(values[0]);
      await settle();
      await back();
    }
  }
  const genie = page.locator('header.top button.genie-btn');
  if (questions && (await genie.count())) {
    if ((await genie.getAttribute('aria-expanded')) !== 'true') await genie.click();
    await askEach(page, settle, '.genie .g-sugg button.sugg', questions, log, where);
    const rowAsk = page.locator('table.tbl tbody button.row-ask').first();
    if (await rowAsk.count()) {
      await rowAsk.click();
      await settle();
      await askEach(page, settle, '.genie .g-sugg[aria-label^="Questions about"] button.sugg', 1, log, `${where} record`);
    }
    const close = page.locator('.genie button[aria-label="Close Ask Genie"]');
    if (await close.count()) await close.click();
    await back();
  }
  for (let i = 0; questions && i < v; i += 1) {
    if (await views.count()) {
      await views.nth(i).click();
      await settle();
    }
    const chips = await page.locator('[data-question]').count();
    if (chips) {
      await askEach(page, settle, '[data-question]', chips, log, `${where} chat`);
      const fresh = page.locator('button.link', { hasText: 'New chat' });
      if (await fresh.count()) {
        await fresh.first().click();
        await settle();
      }
      await back((await views.count()) ? i : -1);
    }
  }
}

export const PERIOD_PICK = { from: '2026-11-01', to: '2026-11-02' };

export async function walkPerformance(page, settle, { log, where }) {
  const area = page.locator('[data-performance]');
  if (!(await area.count())) return false;
  for (const [choice, text] of PERIODS) {
    await area.getByRole('button', { name: text, exact: true }).click();
    if (choice === CUSTOM) {
      await area.locator('input[name="my_work_from"]').fill(PERIOD_PICK.from);
      await area.locator('input[name="my_work_to"]').fill(PERIOD_PICK.to);
    }
    await settle();
    const more = area.locator('[data-my-work-more]');
    if (await more.count()) {
      await more.click();
      await settle();
    }
  }
  await area.getByRole('button', { name: PERIODS.find(([choice]) => choice === DEFAULT_PERIOD)[1], exact: true }).click();
  await settle();
  log(`${where}: My work asked for ${PERIODS.length} periods`);
  return true;
}

export async function requestMyWork(page, { log, where }) {
  const bodies = PERIODS.map(([choice]) => periodBody(choice, PERIOD_PICK.from, PERIOD_PICK.to, 'UTC'));
  const statuses = await page.evaluate(async (list) => {
    const app = await (await fetch('/api/app')).json();
    const out = [];
    for (const body of list) {
      const resp = await fetch('/api/my_work', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: app.pages[0].id, ...body }) });
      out.push(resp.status);
    }
    return out;
  }, bodies);
  if (statuses.some((status) => status !== 200)) throw new Error(`${where}: My work answered ${statuses.join(', ')} for its periods`);
  log(`${where}: no My work screen, so its ${PERIODS.length} periods were requested from the App's own route`);
}

const APP_PLACES = ['dashboard', 'work', 'plan', 'performance', 'runs', 'alerts', 'settings'];

async function walkTopBarApp(page, settle, { rows, questions, log }) {
  const pageIds = await page.evaluate(async () => ((await (await fetch('/api/app')).json()).pages || []).map((p) => p.id));
  let walked = 0;
  let performed = false;
  for (const id of pageIds) {
    for (const place of APP_PLACES) {
      await page.evaluate((h) => { location.hash = h; }, `#/${encodeURIComponent(id)}/${place}`);
      await settle();
      if ((await page.evaluate(() => location.hash)).split('?')[0].split('/')[2] !== place) continue;
      walked += 1;
      const where = `${id} ${place}`;
      await walkScreen(page, settle, { rows, questions: 0, log, where, home: await screenOf(page), goBack: () => page.evaluate((h) => { location.hash = h; }, `#/${encodeURIComponent(id)}/${place}`) });
      performed = (await walkPerformance(page, settle, { log, where })) || performed;
    }
    const mode = page.locator('header.top [data-mode-switch] [data-mode="genie"]');
    if (questions && (await mode.count())) {
      await page.evaluate((h) => { location.hash = h; }, `#/${encodeURIComponent(id)}/work`);
      await settle();
      await mode.click();
      await settle();
      const chips = await page.locator('[data-question]').count();
      const asked = chips ? await askEach(page, settle, '[data-question]', Math.min(chips, questions), log, `${id} chat`)
        : await askEach(page, settle, '.genie .g-sugg button.sugg', questions, log, id);
      if (!asked) throw new Error(`${id}: Genie offered no suggested question to record`);
      // The Genie panel offers four suggestions; a use case with more has the rest typed into the composer, as a person would.
      const rest = (await page.evaluate(async (pid) => ((await (await fetch('/api/app')).json()).pages || []).find((p) => p.id === pid)?.questions || [], id)).slice(asked, questions);
      for (const q of rest) {
        await page.locator('.g-in input').fill(q);
        await page.locator('.g-in button[type="submit"]').click();
        await page.waitForFunction(() => document.querySelectorAll('.msg--genie').length > 0 && !document.querySelector('.msg--genie .g-step'), null, { timeout: GENIE_WAIT_MS });
        await settle();
        log(`${id}: Genie answered "${q.slice(0, 80)}"`);
        const fresh = page.locator('.genie .g-h button.link', { hasText: 'New chat' });
        if (await fresh.count()) { await fresh.click(); await settle(); }
      }
    }
  }
  return { walked, performed };
}

export async function recordMvpApp(context, { url, authHeaders = {}, exchanges, blocked, log = () => {}, rows = 2, questions = 4, periods = false }) {
  const page = await context.newPage();
  const origin = new URL(url).origin;
  await page.route((u) => u.origin === origin && u.pathname.startsWith('/api/'), async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (!showcaseCanRead(request.method(), pathname)) return refuse(route, blocked, request.method(), pathname);
    return passOn(route, exchanges, { url: request.url(), headers: { ...request.headers(), ...authHeaders }, postData: request.postData() || undefined });
  });
  const quiet = apiWatch(page);
  const settle = async (options) => {
    await idle(page);
    return quiet(options);
  };
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.locator('.app').waitFor({ timeout: 120000 });
    await settle();
    const nav = page.locator('nav.side button');
    const n = await nav.count();
    let performed = false;
    // REQ-506: the App shell has no side rail; each use case opens at #/<use case>/<place>, and Genie is a mode of the top bar.
    if (n === 0) {
      const places = await walkTopBarApp(page, settle, { rows, questions, log });
      performed = places.performed;
      if (periods && !performed) await requestMyWork(page, { log, where: origin });
      log(`MVP App ${origin}: walked ${places.walked} places`);
      return;
    }
    for (let i = 0; i < n; i += 1) {
      const title = (await nav.nth(i).innerText()).split('\n')[0].trim();
      const here = nav.nth(i);
      await here.click();
      await page.waitForFunction((at) => document.querySelectorAll('nav.side button')[at]?.getAttribute('aria-current') === 'page', i, { timeout: 30000 });
      await settle();
      const shared = ['Overview', 'Impact'].includes(title);
      const hash = await page.evaluate(() => location.hash);
      const goBack = () => page.evaluate((h) => { location.hash = h; }, hash);
      await walkScreen(page, settle, { rows, questions: shared ? 0 : questions, log, where: title, home: await screenOf(page), goBack });
      performed = (await walkPerformance(page, settle, { log, where: title })) || performed;
    }
    if (periods && !performed) await requestMyWork(page, { log, where: origin });
    log(`MVP App ${origin}: walked ${n} screens`);
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.close();
  }
}
