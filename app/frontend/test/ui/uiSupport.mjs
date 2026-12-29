import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createLogger as createViteLogger, createServer } from 'vite';
import * as engines from 'playwright';
import { HARNESS_USE_CASE } from './implementFixtures.js';
import { expandBuild } from '../../../scripts/showcaseRecorder.mjs';
import { ASSET_FILTER_STORAGE } from '../../src/lib/implementControl.js';
import { buildChoiceKey } from '../../src/lib/wizardDraft.js';
import { APP_STORAGE_LABEL, caseIdOf } from '../../src/lib/implementWizard.js';

export { expandBuild };

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { makeApp } = createRequire(import.meta.url)('../../../backend/test/support/implementApp.js');
const VCP = createRequire(import.meta.url)('../../../backend/lib/valueCasePlan.js');
const appShell = createRequire(import.meta.url)('../../../backend/lib/appShell.js');
const { appShellCatalog } = appShell;
export const CURRENT_BUILD = appShell.bundledBuildStamp();
const UNKNOWN_BUILD = { version: '', shell: '' };

export const TEST_HOST = process.env.INSPIRE_TEST_HOST || '127.0.0.1'; // sync Q-C22-5
export const PREBUNDLED_ENV = 'INSPIRE_UI_PREBUNDLED';

// GET /api/inspire/value/totals needs the Inspire Database and warehouse, like server.js; a stub that skips this check hid a live 400.
export function totalsQueryMissing(req, res) {
  if (req.query.inspire_database && req.query.warehouse_id) return false;
  res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
  return true;
}

export function viteOptions(cacheDir) {
  return { root: frontend, configFile: path.join(frontend, 'vite.config.js'), cacheDir, logLevel: 'error', clearScreen: false };
}

export const VITE_CACHE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-ui-vite-'));
process.once('exit', () => fs.rmSync(VITE_CACHE_DIR, { recursive: true, force: true }));
const prebundled = process.env[PREBUNDLED_ENV] ? path.join(process.env[PREBUNDLED_ENV], 'deps') : '';
if (prebundled && fs.existsSync(path.join(prebundled, '_metadata.json'))) fs.cpSync(prebundled, path.join(VITE_CACHE_DIR, 'deps'), { recursive: true });

let browser;
let servers = null;
let lastUi = 0;
const backends = new Map();
export const UI_HEADER = 'x-inspire-ui-test';
// Chromium's code for a request aborted by a network change. macOS sends it for in-flight loads, even on 127.0.0.1.
export const NETWORK_CHANGED = 'net::ERR_NETWORK_CHANGED';
function networkChangedAborts(record, url) {
  record.networkChanged = (record.networkChanged || 0) + 1;
  console.warn(`[uiSupport] ${NETWORK_CHANGED} on ${String(url).slice(0, 160)}: the boot guard reloads the page once; not counted as a page error`);
}

function backendFor(id) {
  if (id !== undefined) return backends.get(String(id)) || null;
  return backends.size === 1 ? [...backends.values()][0] : null;
}

// First-screen diagnostics. Every dump goes to INSPIRE_UI_DIAG_DIR (one JSON file per dump). Ring buffers keep the last N events of this process.
const DIAG_DIR = process.env.INSPIRE_UI_DIAG_DIR || path.join(os.tmpdir(), `inspire-ui-diag-${os.userInfo().username}`); // per user: a shared /tmp dir owned by another user made every dump throw EACCES
const rejects = [];
const viteEvents = [];
const viteRequests = [];
const backendEvents = [];
let requestSeq = 0;
const recordByPage = new WeakMap();
const remember = (list, item) => { list.push(item); if (list.length > 200) list.shift(); };

function dispatch(req, res) {
  const id = req.headers[UI_HEADER];
  delete req.headers[UI_HEADER];
  const entry = { t: new Date().toISOString(), uiId: id ?? null, method: req.method, url: req.url.slice(0, 200), status: null, ms: null };
  remember(backendEvents, entry);
  const started = Date.now();
  res.on('finish', () => { entry.status = res.statusCode; entry.ms = Date.now() - started; });
  const app = backendFor(id);
  if (app) return app(req, res);
  const reason = id === undefined ? `a request without ${UI_HEADER} reached ${backends.size} open UI tests` : `no open UI test ${id}`;
  remember(rejects, { t: new Date().toISOString(), method: req.method, url: req.url, uiId: id ?? null, reason });
  res.statusCode = 503;
  res.end(reason);
}

// Every request vite receives, before its proxy and transforms run. A request with a vite entry but no finish is stuck in vite.
// Added to the middleware stack after createServer, not as a plugin: a plugin changes the vite config hash and forces a re-optimization.
function traceRequests(req, res, next) {
  const entry = { t: new Date().toISOString(), method: req.method, url: String(req.url).slice(0, 200), status: null, ms: null, seq: ++requestSeq };
  remember(viteRequests, entry);
  const started = Date.now();
  res.on('finish', () => { entry.status = res.statusCode; entry.ms = Date.now() - started; });
  next();
}

// Dependency-optimizer notes of this process's dev server. A re-optimization after start reloads the page's modules under it, so a test asserts there are none.
export const optimizerNotes = [];
function optimizerLogger() {
  const real = createViteLogger('error', { allowClearScreen: false });
  const plain = (msg) => String(msg).replace(/\x1b\[[0-9;]*m/g, '');
  return {
    ...real,
    info(msg) { if (/optimi[sz]/i.test(String(msg))) optimizerNotes.push(plain(msg)); },
    warn(msg, opts) { remember(viteEvents, { t: new Date().toISOString(), level: 'warn', msg: plain(msg).slice(0, 1000) }); real.warn(msg, opts); },
    error(msg, opts) { remember(viteEvents, { t: new Date().toISOString(), level: 'error', msg: plain(msg).slice(0, 1000) }); real.error(msg, opts); },
  };
}

export async function freePort() {
  const s = net.createServer();
  await new Promise((resolve, reject) => { s.once('error', reject); s.listen(0, TEST_HOST, resolve); });
  const { port } = s.address();
  await new Promise((resolve) => s.close(resolve));
  return port;
}

function plantPlugins() {
  if (!process.env.INSPIRE_UI_PLANT) return [];
  const { file, from, to } = JSON.parse(process.env.INSPIRE_UI_PLANT);
  return [{ name: 'inspire-ui-plant', enforce: 'pre', transform(code, id) {
    if (!id.split('?')[0].endsWith(file)) return null;
    if (!code.includes(from)) throw new Error(`plant: ${from} not found in ${file}`);
    return code.replace(from, to);
  } }];
}

async function startServers() {
  const backend = http.createServer(dispatch);
  await new Promise((resolve) => backend.listen(0, TEST_HOST, resolve));
  const url = `http://${TEST_HOST}:${backend.address().port}`;
  try {
    const vite = await createServer({
      ...viteOptions(VITE_CACHE_DIR),
      plugins: plantPlugins(),
      customLogger: optimizerLogger(),
      server: { host: TEST_HOST, port: await freePort(), proxy: { '/api': url, '/showcase': url, '/run': url }, hmr: false },
    });
    vite.middlewares.stack.unshift({ route: '', handle: traceRequests });
    try {
      await vite.listen();
    } catch (e) {
      await vite.close();
      throw e;
    }
    return { backend, vite, origin: `http://${TEST_HOST}:${vite.httpServer.address().port}` };
  } catch (e) {
    backend.closeAllConnections();
    await new Promise((resolve) => backend.close(resolve));
    throw e;
  }
}

function sharedServers() {
  if (!servers) servers = startServers().catch((e) => { servers = null; throw e; });
  return servers;
}

// REQ-150 / R27: innerText of a closed disclosure is '', and the SQL sits under Advanced, so a dialog's statements are read with textContent and split on the ';' that ends each one.
export const sqlStatementsOf = (text) => String(text ?? '').split(';').map((s) => s.trim()).filter(Boolean);

// REQ-444: the Results page shows one of two views (Use cases, Overview; Overview has the Story and Documents panels, see toDocuments); a test opens the view that holds the block it reads.
export const toView = (page, name) => page.locator('nav[aria-label="Results sections"] [data-results-nav-item]').filter({ hasText: new RegExp(`^${name}`) }).click();

// C28 (REQ-568): the Documents panel of Overview (it holds what the Assets view held).
export const toDocuments = async (page) => { await toView(page, 'Overview'); await page.locator('[data-overview-panel="documents"]').click(); };

export async function closeBrowser() {
  const started = servers;
  servers = null;
  if (browser) await browser.close();
  browser = null;
  const up = started && await started.catch(() => null);
  if (!up) return;
  await up.vite.close();
  up.backend.closeAllConnections();
  await new Promise((resolve) => up.backend.close(resolve));
}

const ASKING = new WeakMap();

const SENT = new WeakMap();

export async function domQuiet(page, { quietMs = 150, capMs = 3000 } = {}) {
  await page.evaluate(([ms, cap]) => new Promise((done) => {
    let quiet = 0;
    const finish = () => { observer.disconnect(); clearTimeout(quiet); clearTimeout(end); done(); };
    const observer = new MutationObserver(() => { clearTimeout(quiet); quiet = setTimeout(finish, ms); });
    const end = setTimeout(finish, cap);
    observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    quiet = setTimeout(finish, ms);
  }), [quietMs, capMs]);
}

const SETTLE_MS = 1000;
const motionDone = (node, cap = 1000) => {
  const finite = (a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime);
  const nodes = [];
  for (let n = node; n; n = n.parentElement) nodes.push(n);
  const anims = node ? nodes.flatMap((n) => n.getAnimations()) : document.getAnimations();
  return Promise.race([Promise.all(anims.filter(finite).map((a) => a.finished.catch(() => null))), new Promise((done) => { setTimeout(done, cap); })]).then(() => undefined);
};
let settledBoxes = false;
function settleBoxes(page) {
  if (settledBoxes) return;
  settledBoxes = true;
  const proto = Object.getPrototypeOf(page.locator('body'));
  const box = proto.boundingBox;
  proto.boundingBox = async function boundingBox(options) {
    await this.evaluate(motionDone, SETTLE_MS, { timeout: options?.timeout ?? 5000 }).catch(() => null);
    return box.call(this, options);
  };
}

export async function idle(page, { held = () => false, timeout = 15000 } = {}) {
  const asking = ASKING.get(page);
  const sent = () => SENT.get(page)?.n ?? 0;
  for (let round = 0; round < 5; round += 1) {
    await page.evaluate(() => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(() => undefined));
    const before = sent();
    if (asking) await until(() => [...asking].every(held), 'every ask the page sent is answered', timeout).catch(async (e) => { await dumpFor(page, 'idle: asks not answered'); throw e; });
    await painted(page);
    if (!asking || ![...asking].some(held)) await page.waitForFunction(() => !document.querySelector('[data-value-run-progress][aria-busy="true"]'), null, { timeout, polling: 50 }).catch(() => null);
    await domQuiet(page);
    if (sent() === before) return;
  }
}

// Writes one diagnostic JSON for the UI behind this page: DOM state, page errors, in-flight asks, the last responses, dispatch 503s, vite errors.
export async function dumpFor(page, reason) {
  const record = recordByPage.get(page);
  if (!record) return null;
  const closed = page.isClosed();
  const probe = closed ? null : await Promise.race([
    page.evaluate(() => ({
      readyState: document.readyState,
      bodyTextLength: document.body.innerText.length,
      bodyHead: document.body.innerText.slice(0, 300),
      ariaStep: document.querySelector('[aria-current="step"]')?.innerText ?? null,
      alerts: [...document.querySelectorAll('[role="alert"]')].map((e) => e.innerText.slice(0, 200)),
      url: location.href,
    })),
    new Promise((resolve) => setTimeout(() => resolve({ error: 'page.evaluate did not answer in 5 s' }), 5000)),
  ]).catch((e) => ({ error: e.message }));
  const payload = {
    reason, at: new Date().toISOString(), pid: process.pid, uiId: record.id, origin: record.origin, pageClosed: closed,
    msFromOpen: Date.now() - record.opened, firstPaintMs: record.firstPaintMs ?? null, dom: probe,
    pageErrors: record.pageErrors.slice(-50),
    inFlight: [...(ASKING.get(page) || [])].map((r) => ({ method: r.method(), url: r.url().slice(0, 300) })),
    responses: record.responses.slice(-40),
    backendRequests: backendEvents.filter((e) => e.uiId === record.id).slice(-40),
    dispatchRejects: rejects.filter((r) => r.uiId === record.id || r.uiId === null).slice(-30),
    viteRequests: viteRequests.slice(-60),
    viteErrors: viteEvents.slice(-30),
  };
  const file = path.join(DIAG_DIR, `${process.pid}-ui${record.id}-${Date.now()}.json`);
  try {
    fs.mkdirSync(DIAG_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(payload, null, 2));
  } catch (e) {
    console.warn(`[uiSupport] diagnostic dump not written (${e.code || e.message}); the test's own failure stands`);
    return null;
  }
  return file;
}


// REQ-457a: the key the Build wizard remembers its Standard or Advanced choice under, for the harness use case.
export const HARNESS_BUILD_KEY = buildChoiceKey({ host: 'https://workspace.example.com', inspireDatabase: 'main.inspire', sessionId: '42', useCaseId: caseIdOf(HARNESS_USE_CASE) });

// `build` seeds the remembered choice before the page loads: 'advanced' (default) keeps every existing test on What to deliver as it was; null seeds nothing.
export async function openUi(open, overrides = {}, query = '', { mount, init, build = 'advanced' } = {}) {
  if (!browser) browser = await engines[process.env.INSPIRE_UI_ENGINE || 'chromium'].launch(); // W64 (REQ-806): INSPIRE_UI_ENGINE=firefox|webkit re-runs a ui test on that engine
  // REQ-418: the Apps proxy forwards the signed-in person (x-forwarded-email); the harness forwards the same person as the overridden `me`.
  // REQ-435: the saved Value at stake answers are read from the server; a test that does not mount them gets none (its own mount wins, it runs first).
  const withAnswers = (app) => {
    mount?.(app);
    // REQ-508 L6b: the Setup wizard inside an App reads who is signed in, creates the database and reads the notebook; the Config page reads the DBC info; unmocked, each is a page error.
    app.get('/api/me', (_req, res) => res.json({ person: { username: 'owner@example.com' } }));
    app.post('/api/setup/create-database', (_req, res) => res.json({ ok: true }));
    app.get('/api/notebook', (_req, res) => res.json({ path: '' }));
    app.get('/api/dbc/info', (_req, res) => res.json({}));
    // REQ-585 9: a launch polls the labelling progress; a test that does not mount it gets none.
    // RC3-W2b-04: the wizard's Review step asks for the catalog table counts; a test that does not mount them gets none (its own mount wins, it runs first).
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [] }));
    // The wizard's App look lists and the Lakebase catalog check; a test that does not mount them gets none, so the walk never logs a failed request.
    app.get('/api/inspire/implement/app-look', (_req, res) => res.json(appShellCatalog()));
    app.get('/api/inspire/implement/lakebase', (_req, res, next) => (overrides.responses?.['GET /api/2.0/postgres/projects'] ? next() : res.json({ state: 'unknown', detail: '' })));
    app.get('/api/inspire/labels/progress', (_req, res) => res.json({ done: 0, total: 0, state: 'none' }));
    // REQ-587: the Monitor page reads the run plans of its session; a test that does not mount them gets none (its own mount wins, it runs first).
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [] }));
    app.get('/api/inspire/value/answers', (_req, res, next) => (overrides.realAnswers ? next() : res.json({ answers: {} })));
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
    // The Results page asks for each run's recorded figures; a test that does not mount them gets none (its own mount wins, it runs first).
    app.get('/api/inspire/run-figures', (_req, res) => res.json({}));
    // REQ-436/438: the harness warehouse has no dated table, so a test that does not mount them gets the server's fallback case plan over
    // two groups and no run totals (no number on any card). POST preview stays the real server route.
    // REQ-448: the real fallback plan has every driver off; this harness plan turns them on so the wizard tests can walk the steps.
    // REQ-594h: the auto run (no scope in its body) gets no plan here, so a card stays without a value until a test mounts its own plan; the dialog asks with a scope.
    app.post('/api/inspire/value/case-plan', (req, res) => (req.body?.scope === undefined ? res.json({ skipped: true, code: 'no_records', reason: 'no records to value in this table' }) : res.json({ plan: { ...VCP.fallbackPlan([{ column_name: 'region', data_type: 'string' }]),
      drivers: VCP.fallbackPlan([{ column_name: 'region', data_type: 'string' }]).drivers.map((d) => ({ ...d, on: true })),
      table: String(req.body?.table || ''), date_column: 'created_at', days: 365,
      groups: [{ g: 'North', records_per_year: 1200, metrics: {} }, { g: 'South', records_per_year: 800, metrics: {} }] } })));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id
      ? { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }
      : { runs: [], all: { totals: [], n_calculated: 0, n_estimated: 0 } }));
  };
  const made = makeApp({ runDefaults: { inspireDatabase: 'main.inspire', warehouseId: 'wh1' }, useCase: HARNESS_USE_CASE, buildStamp: UNKNOWN_BUILD, forwardedEmail: overrides.me?.userName, ...overrides }, { mount: withAnswers });
  const opened = [];
  let record = null;
  const close = async () => {
    // Dump an anomalous UI (page errors, a slow or missing first paint, a dispatch 503) while its page is still open, so the DOM is captured.
    if (record && !record.dumped && (record.firstPaintMs === undefined || record.firstPaintMs > 5000 || record.pageErrors.length > 0
      || rejects.some((r) => r.uiId === record.id || r.uiId === null))) {
      record.dumped = true;
      await dumpFor(record.page, `test end: firstPaintMs=${record.firstPaintMs ?? 'never'} pageErrors=${record.pageErrors.length}`).catch(() => null);
    }
    const failed = [];
    for (const stop of opened.splice(0).reverse()) await stop().catch((e) => failed.push(e));
    if (failed.length) throw failed[0];
  };
  try {
    const id = String(++lastUi);
    backends.set(id, made.app);
    opened.push(async () => { backends.delete(id); });
    const { origin } = await sharedServers();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { [UI_HEADER]: id } });
    record = { id, page, origin, opened: Date.now(), pageErrors: [], responses: [], firstPaintMs: undefined, networkChanged: 0 };
    // Optional CPU throttle for reproducing load-dependent timing (INSPIRE_UI_CPU_RATE=6). Unset in CI, so the default run is unchanged.
    if (process.env.INSPIRE_UI_CPU_RATE) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.INSPIRE_UI_CPU_RATE) });
      opened.push(async () => { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => null); await cdp.detach().catch(() => null); });
    }
    recordByPage.set(page, record);
    const resize = page.setViewportSize.bind(page);
    page.setViewportSize = async (size) => { await resize(size); await page.evaluate(motionDone, null).catch(() => null); };
    settleBoxes(page);
    // Watchdog: while the page is alive, a request pending for 8 s dumps the page state once (the post-close dump loses in-flight requests).
    const pendingSince = new Map();
    const watchdog = setInterval(() => {
      for (const [req, since] of pendingSince) {
        if (Date.now() - since > 8000 && !record.stallDumped) {
          record.stallDumped = true;
          dumpFor(page, `request pending 8 s: ${req.method()} ${req.url().slice(0, 160)}`).catch(() => null);
        }
      }
    }, 1000);
    watchdog.unref();
    opened.push(async () => { clearInterval(watchdog); });
    await page.addInitScript((key) => {
      if (!globalThis.sessionStorage || !globalThis.localStorage || sessionStorage.getItem('inspire.ui_fresh_page')) return; // a frame with no storage (the recorder's MVP frames) has nothing to reset
      sessionStorage.setItem('inspire.ui_fresh_page', '1');
      localStorage.removeItem(key);
    }, ASSET_FILTER_STORAGE);
    // c30: a non-loopback test host (serverless pod IP) is an insecure origin, where Chromium has no navigator.clipboard; stand in an in-page one so the copy path is exercised there too.
    await page.addInitScript(() => {
      if (navigator.clipboard) return;
      let held = '';
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { held = String(t); }, readText: async () => held } });
    });
    if (build) {
      await page.addInitScript(([key, value]) => {
        if (!globalThis.sessionStorage || !globalThis.localStorage || sessionStorage.getItem('inspire.ui_build_seed')) return;
        sessionStorage.setItem('inspire.ui_build_seed', '1');
        localStorage.setItem(key, value);
      }, [HARNESS_BUILD_KEY, build]);
    }
    opened.push(async () => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.close(); });
    const asking = new Set();
    ASKING.set(page, asking);
    const sent = { n: 0 };
    SENT.set(page, sent);
    page.on('request', (r) => { sent.n += 1; asking.add(r); pendingSince.set(r, Date.now()); });
    for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => { asking.delete(r); pendingSince.delete(r); });
    page.on('framenavigated', (frame) => {
      if (frame !== page.mainFrame()) return;
      for (const r of asking) if (!r.isNavigationRequest()) asking.delete(r);
    });
    const pageErrors = record.pageErrors;
    page.on('pageerror', (e) => pageErrors.push(e.message));
    // A request the OS network change aborted (macOS Chromium, even for 127.0.0.1). The app's boot guard reloads the page once, so the
    // reload recovers it and the abort is not a page error. Each one is logged here, never dropped without a trace.
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      if (m.text().includes(NETWORK_CHANGED)) { networkChangedAborts(record, m.location().url); return; }
      pageErrors.push(m.text());
    });
    page.on('response', (r) => remember(record.responses, { t: new Date().toISOString(), status: r.status(), method: r.request().method(), url: r.url().slice(0, 300) }));
    page.on('requestfailed', (r) => remember(record.responses, { t: new Date().toISOString(), status: 'failed', method: r.method(), url: r.url().slice(0, 300), failure: r.failure()?.errorText }));
    // The default money rule previews three example rows on open; answer every page with a preview so no test sees a failed request. A test's own init stub overrides it.
    await stubMoney('value-preview', () => ({ rows: [{ stake: 1, currency: 'USD' }] }), [])(page);
    if (init) await init(page, origin);
    const firstData = open === 'implement' ? page.waitForResponse((r) => r.url().includes('/api/inspire/implement/status'), { timeout: 20000 }).catch(() => null) : null;
    // Diagnostic only: the first time the body has text, or the first wizard step, is recorded in firstPaintMs. Never fails the test.
    const paint = Date.now();
    page.waitForFunction(() => document.body.innerText.trim().length > 0, null, { timeout: 60000, polling: 100 })
      .then(() => { record.firstPaintMs = Date.now() - paint; }, () => null);
    await page.goto(`${origin}/test/ui/implement.html?open=${open}${query}`);
    await firstData;
    return { made, page, pageErrors, origin, close, id };
  } catch (e) {
    await close().catch(() => null);
    throw e;
  }
}

// REQ-806: a second browser tab (its own context, so its own storage) on the SAME fake backend as `ui`. `person` is sent as x-test-person, which a test's mount turns into the forwarded email.
export async function openTab(ui, { person = '', query = '' } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { [UI_HEADER]: ui.id, ...(person ? { 'x-test-person': person } : {}) } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.addInitScript(([key, value]) => globalThis.localStorage?.setItem(key, value), [HARNESS_BUILD_KEY, 'advanced']);
  return { page, pageErrors, close: () => page.close(), goto: (open) => page.goto(`${ui.origin}/test/ui/implement.html?open=${open}${query}`) };
}

export async function openBuild(state, { init } = {}) {
  const ui = await openUi('implement', state, '', { init });
  try {
    await expandBuild(ui.page);
    return ui;
  } catch (e) {
    await ui.close();
    throw e;
  }
}

export async function closeBuild(page) {
  const panel = page.locator('[data-progress-panel]');
  if (!(await panel.count())) return;
  await panel.getByRole('button', { name: 'Close', exact: true }).click();
  await panel.waitFor({ state: 'detached' });
}

export async function openAsset(page, id) {
  const drawer = page.locator(`[data-mvp-panel="${id}"]`);
  if (await drawer.count()) return drawer;
  // An open asset drawer covers the docked Build progress panel, so it closes first; only then can Close on the progress panel be clicked.
  if (await page.locator('[data-mvp-panel]').count()) await closeAsset(page);
  await closeBuild(page);
  await page.locator(`[data-asset-tile="${id}"] [data-tile-versions]`).click();
  await drawer.waitFor({ timeout: 15000 });
  return drawer;
}

export async function closeAsset(page) {
  await page.keyboard.press('Escape');
  await page.locator('[data-mvp-panel], [data-vibe-features-dialog]').first().waitFor({ state: 'detached' });
}

export async function openFeatures(page) {
  const dialog = page.locator('[data-vibe-features-dialog]');
  if (await dialog.count()) return dialog;
  if (await page.locator('[data-mvp-panel]').count()) await closeAsset(page);
  await closeBuild(page);
  await page.locator('[data-vibe-features]').click();
  await dialog.waitFor({ timeout: 15000 });
  return dialog;
}

export const featuresBox = (page) => page.locator('[data-vibe-features-dialog] [data-vibe-box="mvp"]');
export const featuresText = (page) => featuresBox(page).getByRole('textbox', { name: 'Vibes for the MVP', exact: true });
export const featuresHeld = (page, label) => page.locator('[data-vibe-features-dialog]').getByRole('list', { name: `Asks the ${label} holds`, exact: true })
  .locator('[data-held-ask]').evaluateAll((items) => items.map((li) => [li.dataset.heldAsk, li.querySelector('span').textContent]));

export async function openSettings(page) {
  const dialog = await openFeatures(page);
  await dialog.getByRole('button', { name: 'Need more than words? Open all settings', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  await onStep(page, 'Vibes');
  return page.getByRole('dialog', { name: /^Start Use Case MVP with Genie/ });
}

export const FAKE_CLOCK = { init: (page) => page.clock.install() };

export async function holdClock(page) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
}

export async function watchScrolls(page) {
  await page.addInitScript(() => {
    window.__scrolls = [];
    for (const name of ['scrollIntoView', 'scrollTo']) {
      const real = Element.prototype[name];
      Element.prototype[name] = function watched(...args) {
        window.__scrolls.push(args[0] && typeof args[0] === 'object' ? args[0].behavior || 'auto' : 'auto');
        return real.apply(this, args);
      };
    }
  });
  return () => page.evaluate(() => window.__scrolls.splice(0));
}

export async function steadyBox(locator, { loaded = false, timeout = 15000 } = {}) {
  const end = Date.now() + timeout;
  await locator.waitFor({ state: 'attached', timeout });
  while (Date.now() < end) {
    const box = await locator.evaluate((el, skeletons) => new Promise((done) => {
      if (skeletons && el.querySelector('.animate-pulse')) {
        done(null);
        return;
      }
      const read = () => {
        const r = el.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height, el.scrollHeight, el.scrollWidth, el.scrollTop, el.scrollLeft];
      };
      const first = read();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const next = read();
        done(next.every((v, i) => v === first[i]) ? { x: next[0], y: next[1], width: next[2], height: next[3] } : null);
      }));
    }), loaded);
    if (box) return box;
  }
  throw new Error(`the layout of ${locator} did not settle in ${timeout} ms`);
}

export async function finiteAnimationsDone(page) {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    .map((a) => a.finished.catch(() => null))));
}

export async function pollNow(page, route = '/api/inspire/implement/status', every = 10000) {
  const asked = page.waitForRequest((r) => r.url().includes(route), { timeout: 15000 });
  await page.clock.fastForward(every);
  const request = await asked;
  await request.response();
}

const STEP_HOLDING = {
  'Who uses the App': 'Where it lives', [APP_STORAGE_LABEL]: 'Where it lives', 'Who uses the App and storage': 'Where it lives', 'Run it': 'First run', 'Schedule': 'First run',
  'Use case': 'Data & results', Data: 'Data & results', Results: 'Data & results', Summary: 'Review & build', 'What to build': 'What to deliver', Delivery: 'What to deliver', App: 'Where it lives', 'App placement': 'Where it lives', 'App access': 'Where it lives',
  'App features': 'What people can do', 'App pages': 'Where it lives', 'App look': 'Where it lives', Measure: 'Review & build', 'Keep it fresh': 'First run', Vibes: 'Review & build',
};
const exactly = (label) => {
  const body = label === 'Data & results' ? 'Data(?: & results)?' : label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\s*(\\d+\\.\\s*)?${body}\\s*$`);
};
const isStep = (text, label) => exactly(label).test(text);

export function stepHolding(part) {
  return STEP_HOLDING[part] || part;
}

export async function onStep(page, part) {
  const label = stepHolding(part);
  try {
    await page.locator('[data-wizard-header] [aria-current="step"]', { hasText: exactly(label) }).waitFor({ timeout: 15000 });
  } catch (e) {
    await dumpFor(page, `onStep "${label}" timed out`);
    const shown = await page.locator('[role="alert"] p').allTextContents();
    throw new Error(`the wizard did not reach "${label}": ${shown.join(' | ') || e.message}`);
  }
}

export async function stepsAre(page, expected) {
  const want = expected.join('\n');
  try {
    await page.waitForFunction((w) => [...document.querySelectorAll('[data-wizard-header] ol li')].map((li) => li.textContent).join('\n') === w,
      want, { timeout: 15000 });
  } catch {
    assert.deepEqual(await page.locator('[data-wizard-header] ol li').allTextContents(), expected);
  }
}

export async function openAdvanced(page, what = 'data settings') {
  await page.getByRole('button', { name: `Change ${what}`, exact: true }).click();
}

export async function openRow(page, what) {
  const row = page.getByRole('button', { name: `Change ${what}`, exact: true });
  if (await row.count()) await row.click();
}

export async function openFolded(page, what) {
  const change = page.getByRole('button', { name: `Change ${what}`, exact: true });
  if (await change.count()) await change.click();
}

// Value at stake opens one part at a time (the others are one line each). Opens the part with this title: Change <title> when it is a
// folded line, otherwise Next through the parts before it, as a person would.
export async function moneyPart(page, title) {
  const header = page.locator('[data-money-current] [data-money-part] p').first();
  for (let i = 0; i < 6; i += 1) {
    const text = (await header.innerText().catch(() => '')).trim();
    if (text.replace(/^\d+\.\s*/, '') === title) return;
    const change = page.getByRole('button', { name: `Change ${title}`, exact: true });
    if (await change.count()) { await change.click(); return; }
    await page.locator('[data-money-next]').click();
  }
  throw new Error(`Value at stake has no open "${title}" part`);
}

export async function openAllRows(page) {
  const closed = page.locator('[data-wizard-body] button[aria-expanded="false"][aria-label^="Change "]:not([data-fold-open])');
  for (let i = 0; i < 20 && await closed.count(); i += 1) await closed.first().click();
}

export const BUILD_IT = 'All Good, Build it Now';

export async function dataToResults(page) {
  await nextUntil(page, 'Results');
}

export async function toAppAccess(page) {
  await goToStep(page, 'App placement');
  await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
  await goToStep(page, 'App access');
}

// REQ-599: the App opens as each viewer by default; a test that needs the App's own access (Internal data) opens a policied source
// (openUi({ policies })), which shows the access choice, and this picks it. Without the choice it only reaches the placement step.
export async function toSharedAccess(page) {
  await goToStep(page, 'App placement');
  await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
  if (await page.getByRole('button', { name: 'Change Who sees which rows', exact: true }).count()) {
    await goToStep(page, 'App access');
    await page.getByRole('region', { name: 'App access' }).getByRole('radio', { name: /^Internal data/ }).check();
    await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
    await goToStep(page, 'App placement');
    await openFolded(page, 'Where it lives');
  }
}

// The policies of the harness source tables (main.s.orders is row-filtered): the App's ABAC read returns them, so the access choice shows.
export const POLICIED_SOURCE = { 'main.s.orders': [{ policy_type: 'POLICY_TYPE_ROW_FILTER' }] };

export async function toVibes(page) {
  await nextUntil(page, 'Vibes');
}

// REQ-457: the value dialog covers the wizard; a test that moves on closes it first (Escape), as a person would.
export async function closeValueDialog(page) {
  const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
  if (!(await dialog.count())) return;
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached', timeout: 15000 });
}

// Permission Required opens by itself over the wizard when a step's check meets a grant the person must see (REQ-041, REQ-131); a walk that
// moves on closes it first (Escape), as a person would, so Next is never clicked under the full-page dialog.
export async function closePermissionDialog(page) {
  const dialog = page.locator('[data-permission-dialog=""]');
  if (!(await dialog.count())) return;
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached', timeout: 15000 });
}

// The last step is Review & build in Advanced and Build in Standard (REQ-457a).
export async function toSummary(page) {
  await closeValueDialog(page);
  await page.locator('[data-wizard-header] [aria-current="step"]').waitFor({ timeout: 15000 });
  const labels = await page.locator('[data-wizard-header] ol li').allTextContents();
  await nextUntil(page, labels.some((l) => /^\s*(\d+\.\s*)?Build\s*$/.test(l)) ? 'Build' : 'Review & build');
}

// The App panels are folds of Where it lives (REQ-002): reaching one by its old step name also opens its fold.
const APP_FOLD = { 'App access': 'Who sees which rows', 'Who uses the App': 'Who sees which rows', 'Who uses the App and storage': 'Who sees which rows',
  'App features': 'What people can do', 'App pages': 'Pages', 'App look': 'App look' };
export async function goToStep(page, part) {
  if (part === 'Measure') return openMeasureSettings(page);
  await closeValueDialog(page);
  await goToStepOnScreen(page, part);
  if (APP_FOLD[part]) await openFolded(page, APP_FOLD[part]);
  // REQ-418: after a first version (Add/Remove/Vibe) the identity choice sits under Advanced settings, closed until opened.
  if (APP_FOLD[part] === 'Who sees which rows') {
    const more = page.getByRole('button', { name: 'Change who sees which rows in the App', exact: true });
    if (await more.count()) await more.click();
  }
}

async function goToStepOnScreen(page, part) {
  const label = stepHolding(part);
  // REQ-457: the value dialog has its own step bar, so the wizard's current step is looked up in the wizard header only.
  const current = page.locator('[data-wizard-header] [aria-current="step"]');
  await current.waitFor({ timeout: 15000 });
  const labels = await page.locator('[data-wizard-header] ol li').allTextContents();
  const target = labels.findIndex((l) => isStep(l, label));
  const now = (await current.innerText()).trim();
  const at = labels.findIndex((l) => l.trim() === now);
  if (target < 0) throw new Error(`the wizard has no "${label}" step: ${labels.join(' | ')}`);
  if (target >= at) return nextUntil(page, label);
  for (let i = 0; i < 30 && !isStep(await current.innerText(), label); i += 1) await page.getByRole('button', { name: 'Back', exact: true }).click();
  await onStep(page, label);
}

export async function nextUntil(page, part) {
  const label = stepHolding(part);
  const current = page.locator('[aria-current="step"]');
  await current.waitFor({ timeout: 15000 });
  const steps = page.locator('[data-wizard-header] ol li');
  for (let i = 0; i < 30 && !isStep(await current.innerText(), label); i += 1) {
    const from = await current.innerText();
    // Next folds the section it ends and opens the next one inside the same step, so a change of folded sections counts too.
    const sections = () => [...document.querySelectorAll('[data-fold-line]')].map((e) => e.dataset.foldLine).join(',');
    const was = `${from}|${await page.evaluate(sections)}`;
    // Next reads 'Checking the data…' while a step's check runs; wait for that check to finish before the next click.
    await page.getByRole('button', { name: /Checking/ }).waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    await closePermissionDialog(page);
    await page.getByRole('button', { name: 'Next' }).click({ timeout: 15000 });
    try {
      await page.waitForFunction(([name, folded]) => `${document.querySelector('[aria-current="step"]')?.innerText}|${[...document.querySelectorAll('[data-fold-line]')].map((e) => e.dataset.foldLine).join(',')}` !== `${name}|${folded}`,
        [from, was.slice(from.length + 1)], { timeout: 15000 });
    } catch (e) {
      await dumpFor(page, `nextUntil did not leave "${from}"`);
      const shown = await page.locator('[role="alert"] p').allTextContents();
      throw new Error(`Next did not leave "${from}": ${shown.join(' | ') || e.message}`);
    }
  }
  await onStep(page, label);
}

export async function startMvp(page) {
  await toSummary(page);
  await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled),
    BUILD_IT, { timeout: 15000 });
  await page.getByRole('button', { name: BUILD_IT, exact: true }).click();
}

export function settled(page, selector, { loaded = false, timeout = 15000 } = {}) {
  return steadyBox(page.locator(selector).first(), { loaded, timeout });
}

export async function shot(page, name, fullPage = true) {
  const dir = process.env.PAGE_SHOTS || '';
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await painted(page);
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage });
}

export async function painted(page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

export async function setDark(page, dark) {
  await page.evaluate((on) => document.documentElement.classList.toggle('dark', on), dark);
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => null))));
}

export async function wizardFit(page) {
  await settled(page, '[role="dialog"]', { loaded: true });
  return page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]').getBoundingClientRect();
    const body = document.querySelector('[data-wizard-body]');
    return { top: dialog.top, bottom: dialog.bottom, height: Math.round(dialog.height), scroll: body.scrollHeight, client: body.clientHeight,
      page: document.scrollingElement.scrollHeight };
  });
}

export function assertFitsScreen(fit, name, height = 900) {
  assert.ok(fit.top >= 0 && fit.bottom <= height, `${name}: the dialog sits inside the screen ${JSON.stringify(fit)}`);
  assert.ok(fit.scroll <= fit.client + 1, `${name}: the step needs no scroll (${fit.scroll} > ${fit.client})`);
  assert.ok(fit.page <= height, `${name}: the page itself does not scroll (${fit.page})`);
  return fit;
}

export async function wizardFits(page, name) {
  return assertFitsScreen(await wizardFit(page), name);
}

export async function wizardInScreen(page, name, height = 900) {
  const fit = await wizardFit(page);
  assert.ok(fit.top >= 0 && fit.bottom <= height, `${name}: the dialog sits inside the screen ${JSON.stringify(fit)}`);
  assert.ok(fit.page <= height, `${name}: only the step scrolls, never the page (${fit.page})`);
  return fit;
}

export async function clippedExamples(page, boxes) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const count = await boxes.count();
  if (!count) throw new Error('no vibes box to check');
  const clipped = [];
  for (let i = 0; i < count; i += 1) {
    const box = boxes.nth(i);
    const example = await box.getAttribute('placeholder');
    if (!example) throw new Error(`${await box.getAttribute('aria-label')} has no gray example`);
    await box.fill(example);
    const size = await box.evaluate((el) => ({ scroll: el.scrollHeight, client: el.clientHeight }));
    if (size.scroll > size.client + 1) clipped.push(`${await box.getAttribute('aria-label')}: ${size.scroll}px of text in ${size.client}px`);
    await box.fill('');
  }
  return clipped;
}

export async function until(check, what, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`timed out waiting for ${what}`);
}

/** Launch holds Get Started while a debounced check answers (the output folder: a 500 ms debounce on each change, then one answer).
 *  Its label does not change while it is held, so idle() and a visible-button wait do not cover it. Waits until it is on; the caller's
 *  assertion still fails with its own message if it stays off. */
export async function waitForLaunchReady(page, timeout = 10000) {
  const launch = page.getByRole('button', { name: 'Start run' });
  await until(async () => !(await launch.isDisabled()), 'the output-folder check settled and Get Started is on', timeout);
}

export function watchAsks(page, pick = () => true) {
  const sent = [];
  const open = new Set();
  page.on('request', (r) => { if (pick(r)) { sent.push(r); open.add(r); } });
  for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => { open.delete(r); });
  const quiet = async (ms) => {
    await page.clock.runFor(ms);
    await until(() => open.size === 0, 'every ask is answered');
  };
  return { sent, quiet };
}

// `settle` jumps finite entrance animations (dialog-enter, drawer-enter fade in) to their end, so the resting colours are measured, not a half-faded frame.
export async function lowContrast(page, selectors = ['[data-use-case-pane]', '[data-mvp-panel]', '[role="dialog"]'], { settle = true } = {}) {
  return page.evaluate(([rootSelectors, settleEntrances]) => {
    document.getAnimations().filter((a) => a instanceof CSSTransition || (settleEntrances && a.effect.getComputedTiming().iterations !== Infinity)).forEach((a) => a.finish());
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const parse = (c) => {
      const m = String(c).match(/^rgba?\(([^)]+)\)$/);
      if (m) {
        const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
      }
      ctx.fillStyle = '#010203';
      ctx.fillStyle = String(c);
      if (ctx.fillStyle === '#010203') return null;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return { r, g, b, a: a / 255 };
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const STOP = /(rgba?|hsla?|color|oklab|oklch|lab|lch)\([^)]*\)/g;
    const behind = (el) => {
      const layers = [];
      let opaque = false;
      for (let e = el; e && !opaque; e = e.parentElement) {
        const s = getComputedStyle(e);
        const clipText = s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text';
        if (!clipText && s.backgroundImage.includes('gradient')) {
          const stops = (s.backgroundImage.match(STOP) || []).map(parse).filter(Boolean);
          if (stops.length) {
            layers.push(stops);
            if (stops.every((c) => c.a >= 1)) { opaque = true; break; }
          }
        }
        const c = parse(s.backgroundColor);
        if (c && c.a > 0) { layers.push([c]); if (c.a >= 1) opaque = true; }
      }
      let bases = [opaque ? { r: 0, g: 0, b: 0 } : parse(getComputedStyle(document.body).backgroundColor)];
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        bases = bases.flatMap((b) => layers[i].map((c) => ({ r: c.r * c.a + b.r * (1 - c.a), g: c.g * c.a + b.g * (1 - c.a), b: c.b * c.a + b.b * (1 - c.a) })));
      }
      return bases;
    };
    const found = rootSelectors.flatMap((sel) => [...document.querySelectorAll(sel)]);
    const roots = found.filter((el, i) => found.indexOf(el) === i && !found.some((other) => other !== el && other.contains(el)));
    const low = [];
    let checked = 0;
    const opacityOf = (el) => {
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      return op;
    };
    for (const root of roots) {
      for (const el of [root, ...root.querySelectorAll('*')]) {
        const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
        if ((!own && el.tagName !== 'INPUT') || el.closest('button:disabled, input:disabled, [aria-disabled="true"], [aria-hidden="true"]')) continue;
        const style = getComputedStyle(el);
        const op = opacityOf(el);
        if (op === 0 || style.visibility === 'hidden' || style.backgroundClip === 'text' || style.webkitBackgroundClip === 'text') continue;
        const fg = parse(style.color);
        fg.a *= op;
        const ratio = Math.min(...behind(el).map((bg) => {
          const mixed = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
          const [x, y] = [lum(mixed), lum(bg)].sort((m, n) => n - m);
          return (x + 0.05) / (y + 0.05);
        }));
        checked += 1;
        if (ratio < 4.5) low.push(`${(own || el.value || el.getAttribute('aria-label')).slice(0, 40)}: ${ratio.toFixed(2)}`);
      }
    }
    return { checked, low };
  }, [selectors, settle]);
}

export async function lowContrastThroughAnimations(page, selectors, fractions = [0, 0.25, 0.5, 0.75]) {
  const low = new Set();
  let checked = 0;
  let animations = 0;
  for (const fraction of fractions) {
    animations = await page.evaluate((f) => {
      const running = document.getAnimations().filter((a) => a instanceof CSSAnimation);
      for (const a of running) {
        const timing = a.effect.getComputedTiming();
        a.pause();
        a.currentTime = (Number(timing.delay) || 0) + (Number(timing.duration) || 0) * f;
      }
      return running.length;
    }, fraction);
    const result = await lowContrast(page, selectors, { settle: false });
    checked = Math.max(checked, result.checked);
    for (const line of result.low) low.add(line.replace(/: [\d.]+$/, ''));
  }
  await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
  return { checked, animations, low: [...low] };
}

export function choicesShown(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-choice]')].filter((g) => g.getClientRects().length).map((g) => {
    const own = (el) => el.closest('[data-choice]') === g;
    const inside = (sel) => [...g.querySelectorAll(sel)].filter(own);
    const selected = [
      ...inside('input[type="radio"][value]:checked, input[type="checkbox"][value]:checked').map((i) => i.value),
      ...inside('[data-option][aria-pressed="true"]').map((b) => b.dataset.option),
      ...inside('[data-option-card][aria-checked="true"]').map((b) => b.dataset.optionCard),
      ...inside('select').map((s) => s.value),
      ...(g.hasAttribute('data-choice-value') ? [g.dataset.choiceValue] : []),
    ];
    return { choice: g.dataset.choice, multi: g.hasAttribute('data-choice-multi'), selected, badges: inside('[data-recommended]').map((b) => b.dataset.recommended) };
  }));
}

export async function settleChoices(page) {
  await page.waitForFunction(() => !document.querySelector('[data-wizard-body] .animate-spin, [role="dialog"] .animate-spin, [role="status"].animate-pulse'), null, { timeout: 15000 });
}

export function assertOneBadgeOnDefault(shown, where, { perChoice = false } = {}) {
  const sets = perChoice ? shown.map((c) => c.badges) : [shown.flatMap((c) => c.badges)];
  for (const all of sets) assert.ok(all.length <= 1, `${where}: at most one Recommended badge ${perChoice ? 'on each question' : 'on the step'}, has ${JSON.stringify(all)}`);
  for (const { choice, multi, selected, badges } of shown) {
    if (!badges.length) continue;
    // REQ-457a: How to build opens on the person's remembered choice, which may differ from the recommended one (Standard); the badge still sits on one option.
    if (choice === 'build') continue;
    if (multi) assert.ok(selected.includes(badges[0]), `${where}: ${choice} starts with its badged option ${badges[0]} ticked, ticked ${JSON.stringify(selected)}`);
    else assert.deepEqual(selected, [badges[0]], `${where}: ${choice} starts on its badged option`);
  }
}

export const profileAt = (calls, answer, { status = 200, after = 0, hold = null } = {}) => async (page) => {
  await page.route('**/api/grouping/profile', async (route) => {
    calls.push(JSON.parse(route.request().postData() || '{}'));
    if (after) await new Promise((done) => setTimeout(done, after));
    // hold: a promise the test resolves to release the answer, so a read stays in flight for as long as the test needs.
    if (hold) await hold;
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(answer) });
  });
};

export async function openDetails(page) {
  await page.locator('[data-use-case-details-open]').click();
  return page.getByRole('dialog', { name: /^Use case details: / });
}

export function stubMoney(path, answerOf, calls) {
  return async (page) => {
    await page.route(`**/api/money/${path}`, async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      calls.push(body);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answerOf(body)) });
    });
  };
}

export async function goToStorage(page) {
  await goToStep(page, 'Where it lives');
  await openFolded(page, APP_STORAGE_LABEL);
  return page.getByRole('region', { name: APP_STORAGE_LABEL });
}

export async function onMoneyPart(page, part) {
  const current = `li[data-money-current] [data-money-part="${part}"]`;
  // REQ-457: the dialog reopens on the part where it was left, so an earlier part is a folded line with its own Change button.
  const folded = page.locator(`[data-money-part="${part}"] button`);
  if (!(await page.locator(current).count()) && (await folded.count())) await folded.first().click();
  for (let i = 0; i < 5 && !(await page.locator(current).count()); i += 1) await page.locator('[data-money-next]').click();
  await page.locator(current).waitFor({ timeout: 15000 });
}

// REQ-457: Measure is no longer a step. Goes to the last step, opens the value dialog from the value line (Edit, or Calculate value),
// clicks Edit on "How the MVP measures it", then walks the money parts to `part` (the first part when empty).
export async function openMeasureSettings(page, part = '') {
  if (!(await page.locator('[data-measure-editor]').count())) {
    if (!(await page.locator('[data-measure-settings]').count())) {
      await toSummary(page);
      const edit = page.locator('[data-mvp-value]').getByRole('button', { name: 'Edit', exact: true });
      const calculate = page.locator('[data-mvp-value] [data-value-calculate]');
      await page.locator('[data-mvp-value]').waitFor({ timeout: 15000 });
      if (await calculate.count()) await calculate.first().click(); else await edit.click();
    }
    // REQ-472 (d): the dialog opens on Kinds of value; the measure section sits on the next step, Your data.
    if (!(await page.locator('[data-measure-settings]').count())) await page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).getByRole('button', { name: 'Next', exact: true }).click();
    if (!(await page.locator('[data-option-card="edit"]').isVisible())) await page.locator('[data-measure-settings] summary').click(); // REQ-608 value#7: collapsed at first
    await page.locator('[data-option-card="edit"]').click(); // REQ-608 value#3: Edit is an icon card
  }
  if (part) await onMoneyPart(page, part);
}

// Walks the measure settings to an impact decision: "holdout" (hold back, the default, the last Measure decision) or "kpi" (target KPI).
export async function goToMeasureImpact(page, part = 'holdout') {
  await openMeasureSettings(page);
  const onPart = async () => (await page.locator(`[data-money-part="${part}"]`).count()) > 0
    && page.locator(`[data-money-part="${part}"]`).evaluate((el) => el.closest('li').hasAttribute('data-money-current'));
  // Later decisions are not rendered until Next reaches them, so the impact row may not exist yet.
  for (let i = 0; i < 8 && !(await onPart()); i += 1) await page.locator('[data-money-next]').click();
  await page.getByRole('group', { name: part === 'kpi' ? 'Target KPI' : 'Measure impact' }).waitFor();
}

// REQ-406: opens Permission Required from the See the grant button on the inline App-reads card (the build is expanded first).
export async function openGrantFromCard(page, { timeout = 8000 } = {}) {
  await expandBuild(page);
  await page.locator('[data-app-reads] [data-app-reads-primary="copy"], [data-app-reads] [data-app-reads-choice="copy"]').click({ timeout });
}

// REQ-406: the Build page never opens Permission Required by itself. A person who cannot grant the App's reads sees the inline card;
// this helper asserts nothing opened on load, then (with expect) opens the dialog from the card's See the grant button and closes it,
// so a test that clicks under the full-page dialog starts from a closed one. Without expect it only asserts nothing opened.
export async function closeOnLoadPermission(page, { timeout = 8000, expect: mustOpen = false } = {}) {
  const dialog = page.locator('[data-permission-dialog=""]');
  await page.waitForTimeout(1000);
  if (await dialog.count() > 0) throw new Error('Permission Required opened by itself on load');
  if (!mustOpen) return false;
  await openGrantFromCard(page, { timeout });
  await dialog.waitFor({ timeout });
  await dialog.getByRole('button', { name: 'Close' }).click();
  return true;
}
