const express = require('express');
const { inspireJobName } = require('./lib/jobNames');
const VALUE_DISCLAIMER = require('./lib/valueDisclaimer.json');
const IMPLEMENT_OUTPUT_LABELS = require('./lib/implementOutputLabels.json');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { APP_DIR, BACKEND_DIR } = require('./lib/appPaths');
const { redactConsole, redactCrashes } = require('./lib/redact');
const { installerDataCatalogs } = require('./lib/installerDataCatalogs');

redactConsole();
// Load backend/.env then app/ then repo root — later files only fill keys not already set.
// Never overrides process.env so Databricks App runtime–injected vars always win.
dotenv.config({ path: path.join(BACKEND_DIR, '.env'), quiet: true });
dotenv.config({ path: path.join(APP_DIR, '.env'), quiet: true });
dotenv.config({ path: path.join(APP_DIR, '..', '.env'), quiet: true });
const multer = require('multer');
const crypto = require('crypto');
const yaml = require('js-yaml');
const { stripAiDemoDisclaimerHtml, stripDisclaimerDeep } = require('./stripAiDisclaimer');
const { TEMPLATE_META } = require('./lib/demoDataService');
const { triggerDemoDataPipeline } = require('./lib/demoDataPipeline');
const { unreachableMessage } = require('./lib/unreachable');
const { resolveInspireAppServicePrincipalId, ownServicePrincipalId } = require('./lib/inspireSpGrants');
const {
  inspireReleaseLabel,
  inspireReleaseDisplayLabel,
  inspireJobEnvironments,
  inspireJobTags,
  inspireTaskCompute,
  inspireTagCloud,
  loadInspireTagCloud,
  normalizeUseCasesQualityParams,
  sanitizeInspireNotebookJobParams,
  normalizeV130UseCaseFields,
  agentNotebookFor,
  isInspireDefaultNotebook,
  spillLargeParams,
  readSpilledParams,
  withReadableTables,
  withMetadataSnapshot,
  withAppPrincipal,
} = require('./lib/inspireJobParams');
const { SNAPSHOT_FAILED_MESSAGE, snapshotForLaunch } = require('./lib/metadataSnapshot');
const JC = require('./lib/jobCurrency');
const { notebookParamsFromSessionForGenerateRun } = require('./lib/inspireSessionParams');
const { INSPIRE_DB_SHAPE, USE_CASE_ID_SHAPE, splitInspireDatabase, isTimestampText, queryStepRows, stageBusyStatement, stageBusyOf } = require('./lib/sqlInputs');
const { valueLedgerTable, valueSessionSql, valueOfSession, qualified: qualifiedInspireTable } = require('./lib/inspireValue');
const VE = require('./lib/valueEstimate');
const VT = require('./lib/valueTotals');
const RVT = require('./lib/runValueTags');
const FX = require('./lib/fxRates');
// REQ-103: a run value with the rates its unified total uses; the base is the largest currency, the default the page shows.
const withRates = async (value, specRows = []) => {
  if (value.totals.length < 2) return value;
  const base = [...value.totals].sort((a, b) => b.amount - a.amount)[0].currency;
  return VT.withFx(value, await FX.currencyRates({ base, codes: value.totals.map((t) => t.currency) }), VE.typedRatesOf(specRows, base));
};
const VA_ANSWERS = require('./lib/valueAnswers');
const VR_REVIEW = require('./lib/valueReview');
const { normalizeUseCaseName, renameStatement } = require('./lib/useCaseName');
const { createExecuteSql, lookupWithRetry, runWithRequestDeadline, isTransientSqlFailure } = require('./lib/sqlStatements');
const { raceLaunchCheck, launchCheckMs, previewCheckMs } = require('./lib/launchDeadline');
const RCJ = require('./lib/runCheckJobs');
const { answerMs, fetchWithin } = require('./lib/answerWithin');
const { plural } = require('./lib/plural');
const { jsonOf, registerImplementRoutes } = require('./implementRoutes');
const {
  APP_TOKEN, FROM_FORWARDED_TOKEN, FROM_HEADERS, FROM_REQUEST_TOKEN, PERSON_TOKEN, SCIM_ME_PATH, forwardedTokenOf, grantNotRun, noteJobCreated, meResponse, personTokenOf, requestPerson, withoutGrantsWhenAsked,
} = require('./lib/requestPerson');
const {
  APP_READ_PROBES, discoverReads, discoverWrites, listCatalogs, listSchemas, listTables, listingsOf, outputPlan, runReadPlan, scopeTables, skippedTablesDetail, ucMetadataParts,
  writeRefusalBody,
} = require('./lib/ucReads');
const { isMetricViewType, metricViewSkipLine, probeTableTypes, tableTypeOfDescribe, tableTypeUnknownLine, TYPE_CHECK_BUSY_REASON, UNUSABLE_REASON } = require('./lib/metricViews');
const { createSourceAccess, provenReadable } = require('./lib/sourceAccess');
const { withBusyRetry } = require('./lib/busyRetry');
const { registerShowcaseRoutes, showcaseWriteGuard } = require('./lib/showcase');
const { registerMacroRoutes } = require('./macroRoutes');
const { registerWizPlanRoutes } = require('./lib/wizPlanRoutes');
const { registerScopeCountsRoutes } = require('./lib/scopeCounts');
const { registerMatchRoutes } = require('./lib/matchRoutes');
const { registerRunPlanRoutes, planIdOf } = require('./lib/runPlans');
const { registerScopeDomainsRoute } = require('./lib/scopeDomains');
const { registerScopeAssignRoute } = require('./lib/scopeAssign');
const { registerScopeClassifyRoute } = require('./lib/scopeClassify');
const { registerCandidateRoutes } = require('./lib/candidateRoutes');
const { createLabelProgress, registerLabelProgressRoute } = require('./lib/labelProgress');
const { SCOPE, loadSessionList, loadSessionOverviews, runFigures, sessionListCap, SESSION_LIST_CAP, PORTFOLIO_RUN_CAP } = require('./lib/reviewFigures');
const { LIVE_STEP_STATUSES, liveDomainsOf, liveUseCasesOf } = require('../frontend/src/lib/liveUseCases.js');
const { isInspireOwnName, isInspireOwnSchema } = require('../frontend/src/lib/inspireOwnObjects.js');
const { executiveSummaryOf, firstUseCaseAt, ttfucSeconds, runStartStatement, parseResultsJson, runResultsStatement } = require('./lib/runSummary');
const { tablesText, appReadPermissions, permissionRequired, readStatementsFor } = require('./lib/permissions');
const { spGrantedCatalogs, readAhead, grantedCatalogList, inspireStateOf, schemaInspireStates, PICKER_PROBE_CAP, partialPermission, droppedCatalogs, pickableRows, heldWrites } = require('./lib/spCatalogs');
const { modelCheck, selfCheckRecord, MODEL_CHECK_ROUTE, invokeChatModel, appChatModels, gatewayModels, chatByRank } = require('./lib/modelAccess');
const TL = require('./lib/appTableLabels');
const { replyContent } = require('./lib/appFeedback');
const PM_ERROR = require('./lib/permissionError');
const { apiRefusalText, logApiBody } = require('./lib/apiRefusal');
const { jobCreateWho, runProbe } = require('./lib/capabilityCheck');
const { createJobWithRunAsFallback } = require('./lib/jobCreate');
const { tableProbeStatement, tableAccessReason, isReadDenied, liveLogPath, implementTableName, parseImplementRow, builtTableScopeOf, builtFramingOf, builtTextOf, latestBuiltRowsSql, resultTableNameError, quoteTable, plainTable } = require('./lib/inspireImplement');
const { keepLongInteger, parseExactJson } = require('./lib/exactJson');
const { int64Id, isInt64Id, jsonWithInt64Ids } = require('./lib/int64Id');
const { dataFiltersOf, scopesOfSessions } = require('./lib/dataFilters');
const {
  FEEDBACK_NOT_AVAILABLE,
  isMissingTableError,
  isMissingObjectError,
  firstRunList,
  validateFeedbackBody,
  feedbackInsertStatement,
  sessionBusinessStatement,
  feedbackHistoryStatement,
  latestFeedbackByKey,
} = require('./lib/inspireFeedback');
const { createHostedRun, workspaceFiles } = require('./lib/hostedRun');
const RP = require('./lib/routePolicy');
const LC = require('./lib/launchChoice');
const { crossSiteGuard } = require('./lib/crossSite');
const L = require('./lib/launchLedger');
const LB = require('./lib/launchBoard');
const BP = require('./lib/businessProfiles');
const { workspacePathProblem, rejectUnsafeQueryPath, fsApiPath, attachmentHeader } = require('./lib/workspacePaths');
const { CACHE_REVALIDATE, compressedStatic, staticHeaders } = require('./lib/assetTypes');
const { grantJobViewer, rememberViewer, viewerNoteOf } = require('./lib/jobViewer');
const { discoveryTypeOf } = require('../frontend/src/lib/discoveryType.js');
const { generationFolder } = require('../frontend/src/lib/workspaceLinks.js');
const { createPlaceSql, quotedIdent } = require('../frontend/src/lib/tableName.js');

const app = express();
app.use(PM_ERROR.plainErrors);
app.use(crossSiteGuard);
app.use(require('./lib/serverTiming').serverTiming);
const routePolicy = RP.createRoutePolicy({
  enforce: () => policyEnforced(),
  appName: () => String(process.env.DATABRICKS_APP_NAME || '').trim(),
  appDatabase: () => DEFAULT_INSPIRE_DB,
  personOf: (req) => RP.forwardedPerson(req.headers),
  personToken: (req) => forwardedTokenOf(req),
  readAcl: async (req, token) => jsonOf(dbFetch, resolveHost(req), token,
    `/api/2.0/permissions/apps/${encodeURIComponent(String(process.env.DATABRICKS_APP_NAME || '').trim())}`),
  readMe: (req, token) => jsonOf(dbFetch, resolveHost(req), token, '/api/2.0/preview/scim/v2/Me'),
  readLauncher: (req, target) => readLaunchRecord(req, target),
  runRecorded: (req, runId) => runIsRecorded(req, runId),
  readHistory: (req, sessionId) => readAppDatabaseHistory(req, sessionId),
});
const routePolicyRoutes = RP.enforceRoutePolicy(app, routePolicy);
const hostedRun = createHostedRun({ files: workspaceFiles((...args) => dbFetch(...args)) });
hostedRun.useSessionCheck((req, sessionId, opts) => sessionHidden(req, sessionId, opts));
app.all('/run/:id/{*rest}', hostedRun.viewerGate, (req, res, next) => requireToken(req, res, next), hostedRun.proxy);
app.get('/run/:id', hostedRun.redirect);
app.use(showcaseWriteGuard);
app.use(express.json({ limit: '50mb', reviver: keepLongInteger }));
app.use(withoutGrantsWhenAsked);

// SEC-07 (c23): the Inspire database (tracking tables) is the App's own. A request that names another one (query, body or launch params) gets the
// default instead, unless the caller manages the App. This runs before every route and its policy gate, so no route reads a caller's choice.
app.use('/api', async (req, res, next) => {
  try {
    if (!policyEnforced() || !String(DEFAULT_INSPIRE_DB || '').trim()) return next();
    const own = String(DEFAULT_INSPIRE_DB).trim();
    const asked = (v) => typeof v === 'string' && v.trim() !== '' && v.trim() !== own;
    const body = req.body && typeof req.body === 'object' ? req.body : null;
    const params = body && body.params && typeof body.params === 'object' ? body.params : null;
    const named = asked(req.query && req.query.inspire_database) || (body && asked(body.inspire_database)) || (params && asked(params['02_inspire_database']));
    if (!named || await isManager(req)) return next();
    if (asked(req.query.inspire_database)) {
      const query = { ...req.query, inspire_database: own };
      Object.defineProperty(req, 'query', { value: query, writable: true, configurable: true, enumerable: true });
    }
    if (body && asked(body.inspire_database)) body.inspire_database = own;
    if (params && asked(params['02_inspire_database'])) params['02_inspire_database'] = own;
    next();
  } catch (err) {
    next(err);
  }
});

// ═══════════════════════════════════════════════════
//  Environment Configuration (generic — no defaults)
// ═══════════════════════════════════════════════════

// DATABRICKS_HOST: required — set by the Databricks App runtime or by the admin.
// No hardcoded workspace URL — the app is customer-agnostic.
const DATABRICKS_HOST = (process.env.DATABRICKS_HOST || '').trim();
const DEFAULT_NOTEBOOK_PATH = process.env.NOTEBOOK_PATH || '';

// Installer-injected defaults — pre-fill the Setup Wizard so users skip manual config.
const DEFAULT_WAREHOUSE_ID = process.env.INSPIRE_WAREHOUSE_ID || '';
const DEFAULT_INSPIRE_DB = process.env.INSPIRE_DATABASE || '';
// The catalogs the installer picked for the App to read (REQ-359). Null means every catalog the person can see.
const INSTALLER_DATA_CATALOGS = installerDataCatalogs(process.env.INSPIRE_DATA_CATALOGS);

// Static token (legacy / manual config) — trim so pasted PATs with trailing newlines are accepted
let SERVICE_TOKEN = (process.env.DATABRICKS_TOKEN || '').trim();

// SP OAuth credentials — Databricks App runtime injects these automatically
// when a service principal resource is declared in app.yaml.
// Fallback: installer may also set these via SP_CLIENT_ID/SP_CLIENT_SECRET env vars.
const LAUNCHER_UNKNOWN = 'unknown';
const SP_CLIENT_ID = process.env.DATABRICKS_CLIENT_ID || process.env.SP_CLIENT_ID || '';
const SP_CLIENT_SECRET = process.env.DATABRICKS_CLIENT_SECRET || process.env.SP_CLIENT_SECRET || '';
let spTokenCache = '';    // cached OAuth token
let spTokenExpiry = 0;    // epoch ms when cached token expires
/** In-flight OIDC fetch — concurrent callers await the same promise (singleflight). */
let spRefreshInFlight = null;
/** One chained refresh timer; cleared before rescheduling so bursts don’t stack timers. */
let spScheduledRefreshTimer = null;
const DEBUG_SP_AUTH = process.env.DEBUG_SP_AUTH === '1' || process.env.INSPIRE_DEBUG_SP_AUTH === '1';

function spOAuthTokenStillFresh() {
  if (!spTokenCache) return false;
  if (!spTokenExpiry) return true;
  return Date.now() < spTokenExpiry - 120000; // 2 min skew before expiry
}

/** True when the process has App / installer–style auth (not “host only” from a dev .env). */
function hasDatabricksPlatformAuth() {
  return !!(SERVICE_TOKEN || (SP_CLIENT_ID && SP_CLIENT_SECRET));
}

// Path to the bundled notebook file — try several candidate locations
// v47: switched from DBC archive to direct JUPYTER (.ipynb) format
const { NOTEBOOK_CANDIDATES } = require('./lib/appShell');
const { publishAgent, publishOrReuse, agentFingerprint, agentFolderOf, agentFilePath, notebookInfo } = require('./lib/agentPublish');
const { AGENT_NOTEBOOKS } = require('./lib/inspireJobParams');
// The App ships the split agent itself (no embedded copy); the preview routes read the Discover notebook. When it is missing they answer "not found" and name the path.
const BUNDLED_NOTEBOOK_FILE = 'inspire_discover.ipynb';
const BUNDLED_NOTEBOOK_PATH = agentFilePath(APP_DIR, BUNDLED_NOTEBOOK_FILE);
const IS_IPYNB = true;

// ═══════════════════════════════════════════════════
//  Middleware
// ═══════════════════════════════════════════════════

// CORS — only needed in dev (separate Vite server);
// in production the backend serves the static frontend.
if (process.env.NODE_ENV !== 'production') {
  app.use(cors());
}

// Frontend build dir — `express.static` is mounted AFTER all `/api/*` routes (see SPA block below)
// so API POST/PUT never hit static file middleware first.
const STATIC_DIR = path.join(APP_DIR, 'frontend', 'dist');

/** Inspect deployed UI bundle — used to confirm "No data yet" / demo-data flow shipped. */
function getFrontendBuildInfo() {
  const indexPath = path.join(STATIC_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return { ok: false, reason: 'frontend/dist/index.html missing. Run: cd frontend && npm run build' };
  }
  const html = fs.readFileSync(indexPath, 'utf8');
  const m = html.match(/assets\/index-([A-Za-z0-9_-]+)\.js/);
  const jsBundle = m ? `index-${m[1]}.js` : null;
  const jsPath = jsBundle ? path.join(STATIC_DIR, 'assets', jsBundle) : null;
  let hasDemoDataUi = false;
  if (jsPath && fs.existsSync(jsPath)) {
    try {
      hasDemoDataUi = fs.readFileSync(jsPath, 'utf8').includes('No data yet');
    } catch { /* ignore */ }
  }
  return {
    ok: true,
    jsBundle,
    hasDemoDataUi,
    builtAt: jsPath ? fs.statSync(jsPath).mtime.toISOString() : null,
  };
}

/** Build stamp written beside the bundle at package time (scripts/bundle-backend.mjs); a dev run has none, so every field is null. */
const BUILD_INFO = (() => {
  try {
    const stamp = fs.readFileSync(process.env.INSPIRE_BUILD_INFO_FILE || path.join(BACKEND_DIR, 'build', 'build-info.json'), 'utf8');
    const b = JSON.parse(stamp);
    return { sha: b.sha || null, shortSha: b.shortSha || null, builtAt: b.builtAt || null };
  } catch { return { sha: null, shortSha: null, builtAt: null }; }
})();

// OpenAPI / API Docs
const openapiSpec = yaml.load(fs.readFileSync(path.join(BACKEND_DIR, 'openapi.yaml'), 'utf8'));
const apiDocsHtml = fs.readFileSync(path.join(BACKEND_DIR, 'api-docs.html'), 'utf8');
app.get('/api-docs', (req, res) => res.type('html').send(apiDocsHtml));
const SWAGGER_UI_DIR = [path.join(BACKEND_DIR, 'build', 'swagger-ui'), path.join(BACKEND_DIR, 'node_modules', 'swagger-ui-dist')]
  .find((dir) => fs.existsSync(path.join(dir, 'swagger-ui-bundle.js')));
app.use('/api-docs', SWAGGER_UI_DIR
  ? express.static(SWAGGER_UI_DIR, { index: false, redirect: false, setHeaders: staticHeaders })
  : (req, res) => res.status(404).type('text').send('Swagger UI is not in this App build: run app/scripts/package-for-workspace.sh, or npm ci in app/backend for local development.'));
app.get('/api/openapi.json', (req, res) => res.json(openapiSpec));

// Request logger
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`);
    });
  }
  next();
});

registerShowcaseRoutes(app);

// Multer for file uploads (store in memory)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// ═══════════════════════════════════════════════════
//  Helpers
// ═══════════════════════════════════════════════════

// ── SP Token Management ──
// Refresh token using client_credentials OAuth2 flow.
// Singleflight: parallel callers share one OIDC request. One scheduled timer for proactive refresh.
function scheduleSpTokenRefresh(delayMs) {
  if (spScheduledRefreshTimer) clearTimeout(spScheduledRefreshTimer);
  spScheduledRefreshTimer = setTimeout(() => {
    spScheduledRefreshTimer = null;
    refreshSpToken().catch((e) => console.error('🔑 Scheduled SP refresh failed:', e.message));
  }, delayMs);
  spScheduledRefreshTimer.unref?.();
}

async function refreshSpToken() {
  if (!SP_CLIENT_ID || !SP_CLIENT_SECRET) return;
  if (spRefreshInFlight) return spRefreshInFlight;

  const run = async () => {
    let host = DATABRICKS_HOST || '';
    if (host && !host.startsWith('http')) host = `https://${host}`;
    if (!host) return;

    if (DEBUG_SP_AUTH) console.log('🔑 SP OAuth: fetching token…');
    try {
      const resp = await fetchWithin(`${host}/oidc/v1/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: SP_CLIENT_ID,
          client_secret: SP_CLIENT_SECRET,
          scope: 'all-apis',
        }),
      }, { label: 'The sign-in token request' });
      if (resp.ok) {
        const data = await resp.json();
        spTokenCache = data.access_token || '';
        const expiresIn = data.expires_in || 3600;
        spTokenExpiry = Date.now() + expiresIn * 1000;
        if (DEBUG_SP_AUTH) console.log(`🔑 SP OAuth: cached (expires_in=${expiresIn}s)`);
        const refreshIn = Math.max((expiresIn - 300) * 1000, 60000);
        scheduleSpTokenRefresh(refreshIn);
      } else {
        console.error(`🔑 SP token refresh failed (${resp.status})`); // REQ-806: never the reply body, it can echo credentials
        scheduleSpTokenRefresh(30000);
      }
    } catch (err) {
      console.error('🔑 SP token refresh error:', err.message);
      scheduleSpTokenRefresh(30000);
    }
  };

  spRefreshInFlight = run();
  try {
    await spRefreshInFlight;
  } finally {
    spRefreshInFlight = null;
  }
}

function resolveHost(req) {
  // In a deployed Databricks App with platform auth, always use the runtime-injected host.
  // A stale X-Databricks-Host from browser localStorage can point at another workspace and
  // make Unity Catalog calls use the wrong realm while the token is still the app SP.
  if (process.env.NODE_ENV === 'production' && DATABRICKS_HOST && hasDatabricksPlatformAuth()) {
    let h = String(DATABRICKS_HOST).replace(/\/+$/, '');
    if (h && !h.startsWith('http')) h = `https://${h}`;
    return h || null;
  }
  let host = req.headers['x-databricks-host'] || DATABRICKS_HOST || '';
  host = host.replace(/\/+$/, '');
  if (host && !host.startsWith('http')) host = `https://${host}`;
  return host || null;
}

async function dbFetch(host, token, apiPath, options = {}) {
  if (!host) throw new Error('Databricks host not configured.');
  const notRun = grantNotRun(apiPath, options);
  if (notRun) return new Response(JSON.stringify({ error_code: 'PERMISSION_DENIED', message: notRun }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  const url = `${host}${apiPath}`;
  const { idempotent = false, attempts, ...init } = options;
  const method = init.method || 'GET';
  const ms = answerMs();
  let resp;
  try {
    resp = await withBusyRetry(() => fetchWithin(url, {
      ...init,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    }, { ms, label: `Databricks ${method} ${apiPath.split('?')[0]}` }), { method, signal: init.signal, retryNetwork: idempotent || method === 'GET', attempts });
  } catch (e) {
    if (e && e.timedOut) throw e;
    throw new Error(unreachableMessage(host, e, policyEnforced()));
  }
  await noteJobCreated(apiPath, resp);
  return resp;
}

/** SQL warehouse fallback when REST catalog list is empty (SP often sees catalogs here first). */
async function listCatalogNamesSql(host, token, warehouseId, signal = null) {
  if (!warehouseId) return [];
  try {
    const result = await executeSql(host, token, warehouseId, 'SHOW CATALOGS', undefined, signal ? { signal } : undefined);
    const rows = sqlResultToObjects(result);
    const names = [];
    for (const row of rows) {
      const n =
        row.catalog ??
        row.CATALOG ??
        row.catalog_name ??
        row.namespace ??
        (typeof row.database === 'string' ? row.database : null);
      if (n && typeof n === 'string' && !n.startsWith('__')) names.push(n);
    }
    return [...new Set(names)].sort();
  } catch (err) {
    console.warn(`   ⚠️ SHOW CATALOGS fallback failed: ${err.message}`);
    return [];
  }
}

// REQ-0844: `signal` aborts the statement on the warehouse (executeSql cancels it), so a listing the picker stopped waiting for does not keep running.
async function listSchemasSql(host, token, warehouseId, catalog, signal = null) {
  if (!warehouseId || !catalog) return [];
  try {
    const stmt = `SHOW SCHEMAS IN ${quotedIdent(catalog)}`;
    const result = await executeSql(host, token, warehouseId, stmt, undefined, signal ? { signal } : undefined);
    const rows = sqlResultToObjects(result);
    const out = [];
    for (const row of rows) {
      const name =
        row.databaseName ??
        row.database_name ??
        row.namespace ??
        row.schemaName ??
        row.name;
      if (!name || typeof name !== 'string') continue;
      const full = `${catalog}.${name}`;
      out.push({ name, full_name: full, comment: '' });
    }
    return out;
  } catch (err) {
    console.warn(`   ⚠️ SHOW SCHEMAS fallback failed for ${catalog}: ${err.message}`);
    return [];
  }
}

// One table's type from DESCRIBE TABLE EXTENDED ... AS JSON, its documented "type" field (METRIC_VIEW for a metric view).
// Null when it cannot be read; the caller keeps such a table listed.
// { type } from DESCRIBE ... AS JSON, or { type: null, transient } when the lookup failed; a transient failure is retried once.
async function tableTypeByDescribe(host, token, warehouseId, catalog, schema, name) {
  const got = await lookupWithRetry(() => executeSql(host, token, warehouseId,
    `DESCRIBE TABLE EXTENDED ${quotedIdent(catalog)}.${quotedIdent(schema)}.${quotedIdent(name)} AS JSON`));
  if (got.error) return { type: null, transient: got.transient };
  return { type: tableTypeOfDescribe(got.value.result?.data_array?.[0]?.[0]), transient: false };
}

// `known` holds the full names the REST listing already typed (and the metric views it hid); only the other names are probed.
async function listTablesSql(host, token, warehouseId, catalog, schema, known = new Set()) {
  if (!warehouseId || !catalog || !schema) return { rows: [], leftOut: 0, metricViews: [] };
  try {
    const stmt = `SHOW TABLES IN ${quotedIdent(catalog)}.${quotedIdent(schema)}`;
    const result = await executeSql(host, token, warehouseId, stmt);
    const rows = sqlResultToObjects(result);
    // SHOW TABLES does not say which names are metric views, so the catalog's own table types decide. When information_schema
    // cannot be read, each name the REST listing did not type is read with DESCRIBE TABLE EXTENDED ... AS JSON instead.
    const metricViewNames = new Set();
    const unknownNames = new Set();
    // A name whose type check the workspace could not answer twice: listed as busy, neither usable nor not usable.
    const busyNames = new Set();
    const leftOutNames = new Set();
    let leftOut = 0;
    const probedTypes = new Map();
    try {
      const typed = await executeSql(host, token, warehouseId,
        `SELECT table_name FROM ${quotedIdent(catalog)}.information_schema.tables WHERE table_schema = '${escapeSqlStringLiteral(schema)}' `
        + `AND table_type IN ('METRIC_VIEW', 'METRIC VIEW')`);
      for (const row of sqlResultToObjects(typed)) if (row.table_name) metricViewNames.add(row.table_name);
    } catch (err) {
      console.warn(`   ⚠️ metric view check failed for ${catalog}.${schema}: ${err.message}`);
      const names = rows.map((r) => r.tableName ?? r.table_name ?? r.name)
        .filter((n) => typeof n === 'string' && n && !known.has(`${catalog}.${schema}.${n}`));
      const { types, beyond } = await probeTableTypes(names,
        (name) => tableTypeByDescribe(host, token, warehouseId, catalog, schema, name));
      for (const [name, { type, transient }] of types) {
        if (type) {
          if (isMetricViewType(type)) metricViewNames.add(name);
          else probedTypes.set(name, type);
        } else if (transient) busyNames.add(name);
        else unknownNames.add(name);
      }
      // Names beyond the probe cap are not typed and not shown: they are counted, and the picker says so.
      for (const name of beyond) leftOutNames.add(name);
      leftOut = beyond.length;
      if (unknownNames.size) console.log(tableTypeUnknownLine(unknownNames.size, `${catalog}.${schema}`));
    }
    if (metricViewNames.size) console.log(metricViewSkipLine([...metricViewNames]));
    const out = [];
    for (const row of rows) {
      const tname = row.tableName ?? row.table_name ?? row.name;
      if (!tname || typeof tname !== 'string' || metricViewNames.has(tname) || leftOutNames.has(tname)) continue;
      out.push({
        name: tname,
        full_name: `${catalog}.${schema}.${tname}`,
        catalog_name: catalog,
        schema_name: schema,
        table_type: busyNames.has(tname) ? '' : (probedTypes.get(tname) || 'MANAGED'),
        data_source_format: '',
        updated_at: null,
        created_at: null,
        comment: '',
        owner: '',
        columns: 0,
        // Fail closed: a table whose type cannot be read is shown as not usable, with the plain reason.
        ...(unknownNames.has(tname) ? { usable: false, unusable_reason: UNUSABLE_REASON } : {}),
        ...(busyNames.has(tname) ? { type_check: 'busy', unusable_reason: TYPE_CHECK_BUSY_REASON } : {}),
      });
    }
    return { rows: out, leftOut, metricViews: [...metricViewNames] };
  } catch (err) {
    console.warn(`   ⚠️ SHOW TABLES fallback failed for ${catalog}.${schema}: ${err.message}`);
    return { rows: [], leftOut: 0, metricViews: [] };
  }
}

// The App's own credentials as this process sees them now. getToken reads them through this seam, so a test can pass others.
function currentAppTokens() {
  return {
    production: process.env.NODE_ENV === 'production',
    serviceToken: SERVICE_TOKEN,
    spCredentials: Boolean(SP_CLIENT_ID && SP_CLIENT_SECRET),
    spTokenFresh: spOAuthTokenStillFresh(),
    spTokenCached: spTokenCache,
  };
}

// Synchronous token resolution — uses pre-warmed cached token.
function getToken(req) {
  return tokenFor(req, currentAppTokens());
}

function tokenFor(req, app) {
  // Local dev: PAT from .env wins over browser headers so rotating DATABRICKS_TOKEN works without clearing localStorage.
  if (!app.production && app.serviceToken) {
    return app.serviceToken;
  }

  // REQ-418: in a Databricks App the reads use the App's service principal only. A token the browser sends (a pasted PAT or a Bearer
  // header) is a person's token, so it is ignored there.
  if (!app.production) {
    // 1) Explicit PAT from frontend header
    const pat = req.headers['x-db-pat-token'];
    if (pat) return String(pat).trim();

    // 2) Authorization Bearer header
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const bearer = auth.slice(7).trim();
      if (bearer) return bearer;
    }
  }

  const forwardedClean = forwardedTokenOf(req);

  // 3–5) Databricks App (production + SP): prefer static / SP token over x-forwarded-access-token.
  // Delegated user tokens expire; Inspire Results/SQL should keep working on the app service principal.
  const spBackedApp = app.production && app.spCredentials;
  if (spBackedApp) {
    if (app.serviceToken) return app.serviceToken;
    if (app.spTokenFresh) return app.spTokenCached;
    if (app.spTokenCached) return app.spTokenCached;
    return null;
  }
  if (app.production) return app.serviceToken || app.spTokenCached || null;

  if (forwardedClean) return forwardedClean;
  if (app.serviceToken) return app.serviceToken;
  if (app.spTokenCached) return app.spTokenCached;

  return null;
}

function tokenKindOf(token) {
  if (spTokenCache && token === spTokenCache) return APP_TOKEN;
  if (SERVICE_TOKEN && token === SERVICE_TOKEN && process.env.NODE_ENV === 'production') return APP_TOKEN;
  return PERSON_TOKEN;
}

const personOf = (req) => requestPerson(req, (token) => jsonOf(dbFetch, req.dbHost, token, SCIM_ME_PATH));
const ME_SOURCES = { [FROM_HEADERS]: 'proxy', [FROM_FORWARDED_TOKEN]: 'proxy', [FROM_REQUEST_TOKEN]: 'token' };

async function refreshSpTokenIfStale() {
  if (SP_CLIENT_ID && SP_CLIENT_SECRET) {
    const needRefresh = !spTokenCache || !spTokenExpiry || Date.now() >= spTokenExpiry - 120000;
    if (!needRefresh) return;
    // A token that has not expired still works: refresh behind the request so one slow fetch never holds every route (RC7W-W1a-01).
    if (spTokenCache && Date.now() < spTokenExpiry) refreshSpToken().catch(() => {});
    else await refreshSpToken();
  }
}

// REQ-418: every read, check and launch runs as the App's service principal, so this is the token for all of them.
async function appOwnToken() {
  await refreshSpTokenIfStale();
  return SERVICE_TOKEN || spTokenCache || null;
}


async function currentManagerCheck(req) {
  if (!policyEnforced()) return { check: 'not needed: go/inspire runs outside a Databricks App, so every request uses the developer token', manager: null };
  const verdict = await routePolicy.managerOf(req);
  if (verdict.unreadable) return { check: `go/inspire cannot tell who manages this App, so every manager action is refused: ${verdict.unreadable}`, manager: null };
  return { check: 'ok', manager: verdict.manager };
}

function policyEnforced() {
  return process.env.NODE_ENV === 'production' || Boolean(String(process.env.DATABRICKS_APP_NAME || '').trim());
}

async function requireToken(req, res, next) {
  try {
    await refreshSpTokenIfStale();
    const token = getToken(req);
    req.dbToken = token || '';
    req.dbTokenKind = tokenKindOf(token);
    if (RP.identityFor(req.policyKey) === 'person') {
      req.dbToken = personTokenOf(req);
      req.dbTokenKind = PERSON_TOKEN;
      if (!req.dbToken) return res.status(401).json(RP.noPersonTokenBody(req.policyKey));
    } else if (!token) {
      console.error(`🔒 No token for ${req.method} ${req.path} | forwarded=${!!forwardedTokenOf(req)} spCache=${!!spTokenCache} serviceToken=${!!SERVICE_TOKEN}`);
      return res.status(401).json({ error: 'No authentication token available.' });
    }
    req.dbHost = resolveHost(req);
    if (!req.dbHost) {
      return res.status(400).json({ error: 'Databricks host not configured.' });
    }
    runWithRequestDeadline(next);
  } catch (err) {
    console.error(`🔒 requireToken error: ${err.message}`);
    next(err);
  }
}

// SEC-14 (c23): inside a Databricks App these routes need the App's token like every other route; local development has no host or token to ask for.
function appRequiresToken(req, res, next) {
  return policyEnforced() ? requireToken(req, res, next) : next();
}

const executeSql = createExecuteSql(dbFetch);

// Helper: convert SQL result to array of objects
function sqlResultToObjects(result) {
  const columns = result.manifest?.schema?.columns;
  if (!Array.isArray(columns) || columns.length === 0) {
    console.warn('sqlResultToObjects: missing or empty manifest.schema.columns; treating as 0 rows.');
    return [];
  }
  const colNames = columns.map(c => c.name);
  const rows = result.result?.data_array || [];
  return rows.map(row => {
    const obj = {};
    colNames.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

/** inspire_database must be exactly `catalog_name`.`schema_name` (one dot). */
function invalidSessionId(sessionId) {
  return sessionId != null && String(sessionId).trim() !== '' && !isInt64Id(sessionId);
}

function escapeSqlStringLiteral(value) {
  return String(value ?? '').replace(/'/g, "''");
}

/** True if ALTER TABLE ADD COLUMN failed only because the column is already present. */
function isAlterAddColumnAlreadyExistsError(message) {
  const m = String(message || '');
  return (
    /already exists|ALREADY_EXISTS|DUPLICATE_COLUMN|FIELD_ALREADY_EXISTS|already present|already defined|is already a column|Cannot add column.*already|nested column.*already exists|Column.*already exists|duplicate column name|field.*already exists|Duplicate field/i.test(
      m,
    )
  );
}

async function ensureTableColumns(host, token, warehouseId, table, columns) {
  const tryAddColumn = async (colName, colType) => {
    const colSql = `${colName} ${colType}`;
    const variants = [
      `ALTER TABLE ${table} ADD COLUMN ${colSql}`,
      `ALTER TABLE ${table} ADD COLUMNS (${colSql})`,
    ];
    for (let i = 0; i < variants.length; i++) {
      const sql = variants[i];
      try {
        await executeSql(host, token, warehouseId, sql);
        console.log(`   📌 Added column ${colName} (${i === 0 ? 'ADD COLUMN' : 'ADD COLUMNS'})`);
        return;
      } catch (e) {
        const msg = e.message || String(e);
        if (isAlterAddColumnAlreadyExistsError(msg)) {
          return;
        }
        const tryNext =
          i < variants.length - 1 &&
          /PARSE_SYNTAX_ERROR|ParseException|syntax error|near `ADD`|Unsupported operation|ParsingException|INVALID_SYNTAX|unexpected/i.test(
            msg,
          );
        if (tryNext) {
          console.warn(`   ⚠️ ${colName}: trying alternate ALTER syntax (${msg.substring(0, 140)})`);
          continue;
        }
        throw e;
      }
    }
  };
  for (const [colName, colType] of columns) await tryAddColumn(colName, colType);
}

/**
 * Older __inspire_usecases Delta tables lack Route-1 Genie columns; add them before UPDATE.
 * Tries `ADD COLUMN` (Spark/Inspire notebook style), then `ADD COLUMNS (...)` if the warehouse
 * rejects the first form. Ignores "already exists" so this is safe to repeat.
 */
async function ensureUsecasesGenieRoute1Columns(host, token, warehouseId, ucTable) {
  await ensureTableColumns(host, token, warehouseId, ucTable, [
    ['generate_genie_code_instruction', 'STRING'],
    ['has_genie_code', 'STRING'],
  ]);
}

function workspaceOriginFromHost(host) {
  const h = String(host || '').trim().replace(/\/$/, '');
  if (!h) return '';
  return h.startsWith('http') ? h : `https://${h}`;
}

/** Deep link to a one-off job run in the Databricks workspace UI. */
function databricksJobRunUrl(host, jobId, runId) {
  const origin = workspaceOriginFromHost(host);
  if (!origin || jobId == null || runId == null) return null;
  return `${origin}/#job/${encodeURIComponent(String(jobId))}/run/${encodeURIComponent(String(runId))}`;
}

/**
 * Route 1: one UPDATE per request (fewer Delta commits than reset+mark) + retries on row conflicts.
 * Selected ids → generate_genie_code_instruction Yes + has_genie_code N; others in session → flag No; has_genie unchanged.
 * Empty safeIds → only reset generate_genie_code_instruction to No for the session.
 */
async function runRoute1GenieFlagUpdates(host, token, warehouseId, catalog, schema, sidStr, safeIds) {
  const ucTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
  const inList =
    safeIds.length > 0 ? safeIds.map((id) => `'${escapeSqlStringLiteral(id)}'`).join(',') : '';
  const flagSql =
    safeIds.length === 0
      ? `UPDATE ${ucTable} SET generate_genie_code_instruction = 'No' WHERE session_id = ${sidStr}`
      : `UPDATE ${ucTable} SET
          generate_genie_code_instruction = CASE WHEN id IN (${inList}) THEN 'Yes' ELSE 'No' END,
          has_genie_code = CASE WHEN id IN (${inList}) THEN 'N' ELSE has_genie_code END
        WHERE session_id = ${sidStr}`;

  const runOnce = async () => {
    await executeSql(host, token, warehouseId, flagSql);
  };

  await ensureUsecasesGenieRoute1Columns(host, token, warehouseId, ucTable);
  try {
    await runOnce();
  } catch (e) {
    const m = e.message || String(e);
    if (
      !/UNRESOLVED_COLUMN|42703|cannot be resolved.*generate_genie_code_instruction|generate_genie_code_instruction.*cannot be resolved/i.test(
        m,
      )
    ) {
      throw e;
    }
    console.warn('   🔄 Route1 flags: column unresolved; re-running schema ensure and retry.');
    await ensureUsecasesGenieRoute1Columns(host, token, warehouseId, ucTable);
    await runOnce();
  }
}

async function fetchInspireSessionWidgetRow(host, token, warehouseId, catalog, schema, sessionIdStr) {
  const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;
  const widgetColsBase = `business_name, inspire_database_name, operation_mode, table_election_mode, use_cases_quality, strategic_goals, business_priorities, business_domains, catalogs, schemas_str, tables_str, generate_choices, generation_path, output_language, sql_generation_per_domain, technical_exclusion_strategy, json_file_path`;
  const widgetColsV08 = `${widgetColsBase}, enriched_business_context, enriched_strategic_goals, enriched_business_priorities, enriched_strategic_initiative, enriched_value_chain, enriched_revenue_model, generation_instructions_section`;
  const widgetColsV13 = `${widgetColsV08}, discovery_type, strategic_context`;
  const widgetColsV14 = `${widgetColsV13}, table_scope`;
  const baseCols = `session_id, processing_status, completed_percent, create_at, last_updated, completed_on`;
  const columnSets = [widgetColsV14, widgetColsV13, widgetColsV08, widgetColsBase];
  for (let i = 0; i < columnSets.length; i++) {
    const sql = `SELECT ${baseCols}, ${columnSets[i]} FROM ${table} WHERE session_id = ${sessionIdStr} LIMIT 1`;
    try {
      const result = await executeSql(host, token, warehouseId, sql);
      const rows = sqlResultToObjects(result);
      return rows[0] || null;
    } catch (e1) {
      const msg = String(e1.message || e1);
      const missingColumn = /discovery_type|strategic_context|table_scope|enriched_|generation_instructions_section|UNRESOLVED_COLUMN|FIELD_NOT_FOUND|cannot resolve/i.test(msg);
      if (!missingColumn || i === columnSets.length - 1) throw e1;
    }
  }
  return null;
}

/**
 * Resolve a workspace path to a NOTEBOOK path Jobs can execute (not a bare folder).
 * Tries DIRECTORY listing and /Users/... vs /Workspace/Users/... when get-status fails on legacy paths.
 * @returns {Promise<string|null>}
 */
async function resolveWorkspaceNotebookObjectPath(host, token, candidatePath, denied = null) {
  if (!candidatePath || typeof candidatePath !== 'string') return null;
  const trimmed = candidatePath.trim();
  if (!trimmed) return null;

  const tryPath = async (basePath) => {
    const statusResp = await dbFetch(host, token, `/api/2.0/workspace/get-status?path=${encodeURIComponent(basePath)}`);
    if (!statusResp.ok) {
      if (denied && statusResp.status === 403) denied.path = basePath;
      return null;
    }
    let statusData;
    try {
      statusData = await statusResp.json();
    } catch {
      return null;
    }
    const type = statusData.object_type;
    if (type === 'NOTEBOOK') return basePath;
    if (type === 'DIRECTORY') {
      const listResp = await dbFetch(host, token, `/api/2.0/workspace/list?path=${encodeURIComponent(basePath)}`);
      if (!listResp.ok) return null;
      let listData;
      try {
        listData = await listResp.json();
      } catch {
        return null;
      }
      const notebook = (listData.objects || []).find((o) => o.object_type === 'NOTEBOOK');
      return notebook && notebook.path ? notebook.path : null;
    }
    return null;
  };

  let found = await tryPath(trimmed);
  if (found) return found;
  if (trimmed.startsWith('/Users/') && !trimmed.startsWith('/Workspace/')) {
    found = await tryPath(`/Workspace${trimmed}`);
    if (found) return found;
  }
  return null;
}

/**
 * Create a one-off job and trigger run-now (shared by /api/run and /api/inspire/generate-genie).
 * @param {object} opts
 * @param {Record<string,string>} opts.params notebook base_parameters
 * @param {string} [opts.notebook_path]
 * @param {string} [opts.cluster_id]
 * @param {'discovery'|'genie_regen'|'implement'} [opts.jobType]
 * @param {string} [opts.jobName]
 */
let launchTableReady = false;

async function launchSql(host, statement, token) {
  return sqlResultToObjects(await executeSql(host, token, DEFAULT_WAREHOUSE_ID, statement.sql, statement.parameters));
}

// The route-policy gate runs BEFORE requireToken, so req.dbToken and req.dbHost are not set yet when a policy reader runs (the live
// read sent no credential: "Credential was not sent" 401, then 403 "no record"). These readers take the App's own credential from the
// same source requireToken uses for an app-identity route (getToken), which is the credential recordLaunch INSERTed with. A missing
// credential throws, so the route answers 503 and tries again, never a permanent "no record".
async function policyReadToken(req) {
  await refreshSpTokenIfStale();
  const token = getToken(req);
  if (!token) throw new Error('go/inspire has no credential of its own to read its launch record with');
  return token;
}

async function readLaunchRecord(req, target) {
  if (target.kind === 'session' && req.knownLaunchers && req.knownLaunchers.has(String(target.sessionId))) return req.knownLaunchers.get(String(target.sessionId));
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  if (!table || !DEFAULT_WAREHOUSE_ID) return null;
  const statement = target.kind === 'run'
    ? L.runLauncherStatement(table, target.runId)
    : L.sessionLauncherStatement(table, target.inspireDatabase, target.sessionId);
  if (!statement) return null;
  const token = await policyReadToken(req);
  try {
    return L.launcherOf(await launchSql(resolveHost(req), statement, token));
  } catch (err) {
    if (isMissingTableError(err)) return null;
    throw err;
  }
}

async function runIsRecorded(req, runId) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statement = table && DEFAULT_WAREHOUSE_ID ? L.runLauncherStatement(table, runId) : null;
  if (!statement) return false;
  const token = await policyReadToken(req);
  try {
    return (await launchSql(resolveHost(req), statement, token)).length > 0;
  } catch (err) {
    if (isMissingTableError(err)) return false;
    throw err;
  }
}

async function readAppDatabaseHistory(req, sessionId) {
  const parsed = splitInspireDatabase(DEFAULT_INSPIRE_DB);
  if (!parsed || !DEFAULT_WAREHOUSE_ID) return [];
  const token = await policyReadToken(req);
  return implementApi.loadHistory(resolveHost(req), token, DEFAULT_WAREHOUSE_ID, parsed.catalog, parsed.schema, sessionId, null);
}

// A read that fails is not a new session: a strict caller (the launch check) gets the error and answers 503; the others treat it as not new.
async function sessionIsNew(host, token, inspireDatabase, sessionId, { strict = false } = {}) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statements = DEFAULT_WAREHOUSE_ID ? L.sessionKnownStatements(table || '', inspireDatabase, sessionId) : null;
  if (!statements) return false;
  for (const statement of table ? [statements.ledger, statements.session] : [statements.session]) {
    try {
      if ((await launchSql(host, statement, token)).length) return false;
    } catch (err) {
      if (!isMissingTableError(err)) {
        if (strict) throw err;
        return false;
      }
    }
  }
  return true;
}

function launchRecordUnreadable(label, err) {
  return Object.assign(new Error(`go/inspire could not read the launch record of ${label} just now (${String(err.message).replace(/\s+/g, ' ')}), so it cannot tell whether this may be launched; try again`), { statusCode: 503 });
}

async function isManager(req) {
  if (!policyEnforced()) return true;
  if (!req) return false;
  return Boolean((await routePolicy.managerOf(req).catch(() => ({ manager: false }))).manager);
}

const managerAnswers = new Map();
function managerCached(req) {
  const key = String(RP.forwardedPerson(req.headers) || '');
  const hit = managerAnswers.get(key);
  if (hit && Date.now() - hit.at < 60000) return hit.read;
  const read = isManager(req).then((v) => v, (e) => { managerAnswers.delete(key); throw e; });
  managerAnswers.set(key, { at: Date.now(), read });
  return read;
}

async function launchChoiceOf(req, notebookPath, clusterId) {
  const asked = { notebookPath, clusterId };
  const own = { notebooks: [DEFAULT_NOTEBOOK_PATH, NOTEBOOK_DEST, cachedNotebookPath],
    clusters: [process.env.INSPIRE_CLUSTER_ID, process.env.INSPIRE_DEPLOY_CLUSTER_ID] };
  const plain = LC.ownLaunch(asked, own);
  if (!plain.warnings.length) return plain;
  return (await isManager(req)) ? LC.ownLaunch(asked, { ...own, chooses: true }) : plain;
}

async function launchSessionProblem(req, params) {
  const sessionId = String(params['14_session_id'] || '').trim();
  const inspireDatabase = String(params['02_inspire_database'] || '').trim();
  if (!policyEnforced() || !sessionId || !splitInspireDatabase(inspireDatabase)) return '';
  if (!isInt64Id(sessionId)) return 'The session id must be a numeric go/inspire session id';
  const host = resolveHost(req);
  let fresh;
  let launcher;
  try {
    fresh = await sessionIsNew(host, req.dbToken, inspireDatabase, sessionId, { strict: true });
    if (fresh) return '';
    launcher = String(await readLaunchRecord(req, { kind: 'session', inspireDatabase, sessionId }) || '').trim().toLowerCase();
  } catch (err) {
    throw launchRecordUnreadable(`session ${sessionId}`, err);
  }
  const person = RP.forwardedPerson(req.headers);
  const owns = Boolean(launcher) && launcher === person;
  return LC.sessionLaunchProblem(sessionId, { fresh, launcher, person, manager: owns ? false : await isManager(req) });
}

async function startingSessions(req, inspireDatabase, warehouseId, listed) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statement = table && DEFAULT_WAREHOUSE_ID ? L.startingLaunchStatement(table, inspireDatabase) : null;
  if (!statement) return [];
  try {
    const host = resolveHost(req);
    const shown = new Set(listed.map((s) => int64Id(s.session_id)).filter(Boolean));
    const all = (await launchSql(host, statement, req.dbToken)).filter((l) => isInt64Id(l.session_id));
    // RC6-DIS-03: a listed session also carries its newest launch's run id (rows are newest first), so its card opens Monitor on that run.
    for (const s of listed) if (!s.run_id) s.run_id = all.find((l) => int64Id(l.session_id) === int64Id(s.session_id))?.run_id;
    let launches = all.filter((l) => !shown.has(int64Id(l.session_id)));
    const seen = L.sessionsSeenStatement(inspireDatabase, launches.map((l) => l.session_id));
    if (!seen) return [];
    const known = new Set(sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, seen.sql, seen.parameters)).map((r) => String(r.session_id)));
    launches = launches.filter((l) => !known.has(String(l.session_id)));
    if (!launches.length) return [];
    const token = req.dbToken;
    const rows = await Promise.all(launches.map(async (launch) => {
      const resp = await dbFetch(host, token, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(launch.run_id)}`);
      return resp.ok ? L.startingSessionRow(launch, parseExactJson(await resp.text()), inspireDatabase) : null;
    }));
    return rows.filter(Boolean);
  } catch (err) {
    if (!isMissingTableError(err)) console.warn(`[sessions] the runs that are still starting could not be read, so Start lists only runs that wrote their first row: ${err.message}`);
    return [];
  }
}

// The record write has a bound: a warehouse that never leaves PENDING must not hold the launch open (executeSql has no deadline of its own).
const LAUNCH_RECORD_MS = 60000;

// Whether the ledger holds a row for the run: true or false when it could read, null when it could not say.
async function launchRecordedFor(host, token, runId) {
  const stmt = L.runLauncherStatement(L.launchTableName(DEFAULT_INSPIRE_DB), runId);
  if (!stmt || !DEFAULT_WAREHOUSE_ID) return null;
  try {
    const got = await executeSql(host, token, DEFAULT_WAREHOUSE_ID, stmt.sql, stmt.parameters, { signal: AbortSignal.timeout(LAUNCH_RECORD_MS) });
    return (got?.result?.data_array || []).length > 0;
  } catch (err) {
    return isMissingTableError(err) ? false : null;
  }
}

async function recordLaunch(host, token, record) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  if (!table || !DEFAULT_WAREHOUSE_ID) {
    return { recorded: false, note: 'go/inspire has no database of its own set, so it did not record who launched this run, and only App managers can cancel it' };
  }
  try {
    if (!launchTableReady) {
      await executeSql(host, token, DEFAULT_WAREHOUSE_ID, L.launchCreateSql(table));
      await ensureTableColumns(host, token, DEFAULT_WAREHOUSE_ID, table, [['currency', 'STRING']]); // a ledger made before the run currency was recorded
      launchTableReady = true;
    }
    const insert = L.launchInsertStatement(table, record);
    await executeSql(host, token, DEFAULT_WAREHOUSE_ID, insert.sql, insert.parameters, { signal: AbortSignal.timeout(LAUNCH_RECORD_MS) });
    return { recorded: true };
  } catch (err) {
    console.warn(`launch record write failed for run ${record.runId}: ${err.message}`);
    // An answer the warehouse gave (a refused or failed statement) means the insert did not land. Only a write whose answer was lost
    // (the bound fired and the statement was cancelled, or the network dropped) may have landed.
    const ambiguous = err.code === 'SQL_CANCELLED' || /^Cannot reach/.test(String(err.message || ''));
    return { recorded: false, failed: true, ambiguous, note: `go/inspire could not record who launched this run (${err.message}), so only App managers can cancel it` };
  }
}

// The run is already submitted when its record is written, so a write that fails twice must not leave a run nobody can cancel.
// The write is retried once. If it still fails, the run is stopped (the same credential that submitted it asks Databricks to cancel it)
// and the launch answers 503. Only when that stop also fails does the run stay, and then the launch carries a warning naming it.
async function recordLaunchOrStop(host, token, record, cancelToken = token) {
  let launch = await recordLaunch(host, token, record);
  if (launch.recorded || !launch.failed) return launch;
  launch = await recordLaunch(host, token, record);
  if (launch.recorded || !launch.failed) return launch;
  // Only a write whose answer was lost may have landed (see recordLaunch). Then the ledger decides: a row, or a lookup that cannot answer, keeps the run.
  if (launch.ambiguous && (await launchRecordedFor(host, token, record.runId)) !== false) {
    return { ...launch, warning: `go/inspire started run ${record.runId} but could not confirm its record, so it did not stop the run. Cancel it from the App managers if it is not wanted` };
  }
  const stopped = await dbFetch(host, cancelToken, '/api/2.1/jobs/runs/cancel', {
    method: 'POST',
    body: jsonWithInt64Ids({ run_id: record.runId }, ['run_id']),
  }).then((r) => r.ok, () => false);
  if (stopped) {
    throw Object.assign(new Error(`go/inspire could not record run ${record.runId}, so it asked Databricks to stop the run. Start it again.`), { statusCode: 503 });
  }
  return { ...launch, warning: `go/inspire started run ${record.runId} but could not record it, so Cancel and Run again may refuse it` };
}

// REQ-596: the identity a refused job call ran as (the App's service principal), read with the same token, for the refusal text.
const appMeOf = (host, token) => dbFetch(host, token, '/api/2.0/preview/scim/v2/Me').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
async function jobRefusedWho(host, token) {
  const me = await appMeOf(host, token);
  return jobCreateWho(me.displayName || me.applicationId || me.userName || 'The App');
}

async function triggerInspireNotebookJob(host, token, { params, notebook_path, cluster_id: askedClusterId, jobType = 'discovery', jobName: requestedJobName = '', useCaseIds = [], useCaseName = '', launchedBy = '', writeCheck = null, runCheck = null, beforeJob = null, asker = null, scopePicks = undefined, runAs = '' }) {
  normalizeUseCasesQualityParams(params);
  // Discover has no Measure rule yet: it sends the reporting currency and today's rates (or the saved averages offline).
  // Implement sends its own rule's currency and rates from startVersion, so this only fills a Discover launch.
  if (jobType !== 'implement' && !('currency_rates' in params)) Object.assign(params, await JC.discoverCurrencyParams(params));
  const sanitized = sanitizeInspireNotebookJobParams(params, { scopePicks });
  for (const k of Object.keys(params)) delete params[k];
  Object.assign(params, sanitized);

  const choice = await launchChoiceOf(asker, notebook_path, askedClusterId);
  const cluster_id = choice.clusterId;
  let resolvedPath = String(choice.notebookPath || DEFAULT_NOTEBOOK_PATH || '').trim();
  console.log(`📓 Notebook resolution: frontend="${notebook_path || ''}", env="${DEFAULT_NOTEBOOK_PATH}", resolved="${resolvedPath}"`);

  if (resolvedPath) {
    try {
      const denied = {};
      const verified = await resolveWorkspaceNotebookObjectPath(host, token, resolvedPath, denied);
      // C49-UPG-02: a folder the App cannot read is not a missing notebook; publishing into it would delete and re-import what the person never asked to publish.
      if (!verified && denied.path) throw Object.assign(new Error(`The go/inspire App cannot read ${resolvedPath.split('/').slice(0, -1).join('/')}, where its notebook is. Give the go/inspire App CAN_READ on that folder (or run the installer again), then launch again.`), { statusCode: 403 });
      if (verified) {
        resolvedPath = verified;
        console.log(`📓 Resolved configured path to runnable notebook: ${resolvedPath}`);
      } else {
        console.warn(
          `⚠️ Notebook path missing, no permission, or folder has no .ipynb: "${resolvedPath}". Using ${NOTEBOOK_DEST} (auto-publish).`,
        );
        resolvedPath = '';
      }
    } catch (e) {
      if (e.statusCode) throw e;
      console.warn(`⚠️ Notebook path verify error: ${e.message || e}`);
      resolvedPath = '';
    }
  }

  if (!resolvedPath) {
    try {
      const pub = await ensureNotebookPublished(host, token);
      resolvedPath = pub.path;
      console.log(
        pub.republished
          ? `📓 Notebook re-published to workspace: ${resolvedPath}`
          : `📓 Using workspace notebook: ${resolvedPath}`,
      );
    } catch (pubErr) {
      // C49-UPG-02: a refused or "missing" folder is the App's own missing access, not a missing folder.
      const unseen = /PERMISSION_DENIED|RESOURCE_DOES_NOT_EXIST|does not exist|\b40[34]\b/.test(String(pubErr.message));
      const err = new Error(unseen ? `The go/inspire App cannot reach ${NOTEBOOK_FOLDER}. Give the go/inspire App CAN_READ on that folder (or run the installer again), then launch again.` : `Could not auto-publish notebook: ${pubErr.message}`);
      err.statusCode = unseen ? 403 : 400;
      throw err;
    }
  }

  // One notebook per agent: keep the folder of the chosen notebook, swap its name for the one this job type runs.
  // A notebook the person or installer named explicitly (not an Inspire default name) is never rewritten.
  if (isInspireDefaultNotebook(resolvedPath)) resolvedPath = `${resolvedPath.split('/').slice(0, -1).join('/')}/${agentNotebookFor({ jobType, operation: params['15_operation'] })}`;
  try {
    const verified = await resolveWorkspaceNotebookObjectPath(host, token, resolvedPath);
    if (verified) resolvedPath = verified;
  } catch (_) {}

  const writes = writeCheck ? discoverWrites(params, resolvedPath) : null;
  let outputChecked = '';
  let outputFolder = writes ? writes.folders[0] : '';
  const warnings = [...choice.warnings];
  const warningDetails = [];
  if (writes) {
    const verdict = await writeCheck(writes);
    if (verdict.refused) throw Object.assign(new Error(verdict.refused.message), { statusCode: verdict.refused.status, writeRefusal: verdict.refused });
    outputChecked = verdict.checked;
    if (verdict.generationPath) params['11_generation_path'] = verdict.generationPath;
    if (verdict.folder) outputFolder = verdict.folder;
    warnings.push(...verdict.warnings);
    warningDetails.push(...(verdict.details || []));
  }
  const refusedRun = runCheck && (await runCheck()).find((c) => c.ok === false);
  if (refusedRun) throw Object.assign(new Error(refusedRun.text), { statusCode: 403, capabilities: [refusedRun] });
  if (beforeJob) await beforeJob();

  const businessName = params['00_business_name'] || 'Run';
  const jobName = requestedJobName || inspireJobName(businessName, new Date().toISOString().slice(0, 19));
  const notebookFilename = resolvedPath.split('/').pop() || 'inspire_notebook';
  const inspireRunType = jobType === 'genie_regen' ? 'genie_regen' : (jobType === 'implement' ? 'implement' : 'discovery');
  const launchSession = String(params['14_session_id'] || '').trim();
  const launchDatabase = String(params['02_inspire_database'] || '').trim();
  const openedSession = Boolean(launchedBy) && inspireRunType === 'discovery' && await sessionIsNew(host, token, launchDatabase, launchSession);

  const createPayload = {
    name: jobName,
    tags: inspireJobTags({ runType: inspireRunType, params, businessName, notebookFilename, useCaseIds, useCaseName }),
    tasks: [{
      task_key: 'inspire_notebook',
      notebook_task: {
        notebook_path: resolvedPath,
        base_parameters: await spillLargeParams(params, (sql, parameters) => executeSql(host, token, DEFAULT_WAREHOUSE_ID, sql, parameters)),
        source: 'WORKSPACE',
      },
      ...inspireTaskCompute(cluster_id),
    }],
    ...inspireJobEnvironments(cluster_id),
    max_concurrent_runs: 1,
    ...(runAs ? { run_as: { service_principal_name: runAs } } : {}),
  };

  let job_id;
  console.log(`📋 Creating job: ${resolvedPath}`);
  const sendJobCreate = (body) => dbFetch(host, token, '/api/2.1/jobs/create', { method: 'POST', body: JSON.stringify(body) });
  const createResp = await createJobWithRunAsFallback(sendJobCreate, createPayload);

  if (!createResp.ok) {
    const refusalBody = await createResp.text();
    logApiBody('Job create', createResp.status, refusalBody);
    const err = new Error(apiRefusalText('create the job for this run', createResp.status, refusalBody, createResp.status === 403 ? await jobRefusedWho(host, token) : null));
    err.statusCode = createResp.status;
    throw err;
  }

  const created = parseExactJson(await createResp.text());
  job_id = int64Id(created.job_id) ?? String(created.job_id);
  console.log(`✅ Job created: ${job_id}`);
  const viewer = await grantJobViewer(dbFetch, host, token, job_id, launchedBy);
  if (viewer.note) console.warn(`⚠️ ${viewer.note}`);

  const response = await dbFetch(host, token, '/api/2.1/jobs/run-now', {
    method: 'POST',
    body: jsonWithInt64Ids({ job_id }, ['job_id']),
  });

  if (!response.ok) {
    const refusalBody = await response.text();
    logApiBody('Job run', response.status, refusalBody);
    const err = new Error(apiRefusalText('start the run', response.status, refusalBody, response.status === 403 ? await jobRefusedWho(host, token) : null));
    err.statusCode = response.status;
    throw err;
  }

  const data = parseExactJson(await response.text());
  const runId = int64Id(data.run_id) ?? String(data.run_id);
  rememberViewer(runId, viewer);
  const jobRunUrl = databricksJobRunUrl(host, job_id, runId);
  console.log(`✅ Run submitted: ${runId}, job_id=${job_id}, notebook: ${resolvedPath}`);
  // Every launch is recorded. With no signed-in person the launcher is recorded as unknown, which no person matches, so only App managers can stop it.
  const launch = await recordLaunchOrStop(host, token, { runId, jobId: job_id, runType: inspireRunType, inspireDatabase: launchDatabase, sessionId: launchSession,
    openedSession, launchedBy: launchedBy || LAUNCHER_UNKNOWN, outputFolder, outputChecked, currency: params.currency }, token);
  if (!launchedBy) launch.note = 'no signed-in person launched this run, so the launcher is recorded as unknown and only App managers can cancel it';
  if (launch.warning) warnings.push(launch.warning);
  return {
    run_id: runId,
    job_id,
    notebook_path: resolvedPath,
    job_run_url: jobRunUrl,
    launcher_recorded: launch.recorded,
    ...(launch.note ? { launcher_note: launch.note } : {}),
    viewer_granted: viewer.granted,
    ...(viewer.note ? { viewer_note: viewer.note } : {}),
    ...(warnings.length ? { warnings } : {}),
    ...(warningDetails.length ? { warning_details: warningDetails } : {}),
  };
}

/**
 * Attach compact per-session use case stats from __inspire_usecases (sessions list omits results_json).
 */
async function attachSessionUsecaseOverviews(host, token, warehouseId, catalog, schema, sessions) {
  if (!Array.isArray(sessions) || sessions.length === 0) return;
  const ucTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
  const safeIds = [...new Set(sessions.map((s) => int64Id(s.session_id)).filter(Boolean))];
  if (safeIds.length === 0) return;
  try {
    const bySid = await loadSessionOverviews(
      async (statement) => sqlResultToObjects(await executeSql(host, token, warehouseId, statement.sql, statement.parameters)),
      ucTable,
      safeIds,
    );
    for (const s of sessions) {
      const sid = int64Id(s.session_id);
      if (sid) s.usecase_overview = bySid[sid];
    }
  } catch (e) {
    const why = String(e.message || e);
    console.warn('attachSessionUsecaseOverviews:', why);
    for (const s of sessions) {
      if (int64Id(s.session_id)) s.usecase_overview = { error: why };
    }
  }
}

// ═══════════════════════════════════════════════════
//  Auto-publish — seamless notebook deployment
// ═══════════════════════════════════════════════════

const NOTEBOOK_DEST = (process.env.NOTEBOOK_PATH || `/Shared/inspire-ai/${AGENT_NOTEBOOKS.discover}`).trim();
/** The folder the split agent (both notebooks and inspire_lib.py) is published into. */
const NOTEBOOK_FOLDER = path.posix.dirname(NOTEBOOK_DEST);
/** SHA-256 of last successfully imported bundled notebook — triggers re-import when the file on disk changes. */
const NOTEBOOK_PUBLISH_SIG_FILE = path.join(BACKEND_DIR, '.notebook_publish_sig');
let cachedNotebookPath = DEFAULT_NOTEBOOK_PATH || '';

function getBundledNotebookFingerprint() {
  try {
    return agentFingerprint(APP_DIR);
  } catch {
    return '';
  }
}

async function findPublishedNotebook(host, token) {
  // 1. If we already know the notebook path, verify it still exists
  if (cachedNotebookPath) {
    try {
      const check = await dbFetch(host, token, `/api/2.0/workspace/get-status?path=${encodeURIComponent(cachedNotebookPath)}`);
      if (check.ok) return cachedNotebookPath;
    } catch (_) {}
    // Path gone — re-publish
    cachedNotebookPath = '';
  }

  // 2. Check if notebook already exists at the destination
  try {
    const check = await dbFetch(host, token, `/api/2.0/workspace/get-status?path=${encodeURIComponent(NOTEBOOK_DEST)}`);
    if (check.ok) {
      const data = await check.json();
      if (data.object_type === 'NOTEBOOK') {
        cachedNotebookPath = NOTEBOOK_DEST;
        console.log(`📓 Notebook already exists: ${cachedNotebookPath}`);
        return cachedNotebookPath;
      }
      if (data.object_type === 'DIRECTORY') {
        const listResp = await dbFetch(host, token, `/api/2.0/workspace/list?path=${encodeURIComponent(NOTEBOOK_DEST)}`);
        if (listResp.ok) {
          const listData = await listResp.json();
          const nb = (listData.objects || []).find(o => o.object_type === 'NOTEBOOK');
          if (nb) {
            cachedNotebookPath = nb.path;
            console.log(`📓 Notebook found in folder: ${cachedNotebookPath}`);
            return cachedNotebookPath;
          }
        }
      }
    }
  } catch (_) {}
  return null;
}

/**
 * Ensure the workspace has the bundled notebook. Re-imports automatically when the local
 * agent files (two notebooks and inspire_lib.py) change (signature in `.notebook_publish_sig`).
 * @returns {{ path: string, republished: boolean }}
 */
async function ensureNotebookPublished(host, token, force = false) {
  const explicit = force;
  const fp = getBundledNotebookFingerprint();
  if (fp) {
    try {
      const prev = fs.existsSync(NOTEBOOK_PUBLISH_SIG_FILE)
        ? fs.readFileSync(NOTEBOOK_PUBLISH_SIG_FILE, 'utf8').trim()
        : '';
      if (prev !== fp) {
        console.log(
          prev
            ? '📓 Bundled go/inspire notebook changed since last workspace publish, re-importing.'
            : '📓 Publishing bundled notebook to workspace (new or unsigned bundle).',
        );
        force = true;
        cachedNotebookPath = '';
      }
    } catch (_) {}
  }

  if (!force) {
    const found = await findPublishedNotebook(host, token);
    if (found) return { path: found, republished: false };
  } else {
    console.log('🔄 Re-publishing notebook, overwriting workspace path...');
  }

  // 3. Publish the split agent (checks the lib against the pin both notebooks carry)
  console.log(`📦 Auto-publishing the agent to ${NOTEBOOK_FOLDER}...`);
  const published = await publishOrReuse({ dbFetch, host, token, folder: NOTEBOOK_FOLDER, dir: APP_DIR, explicit });
  cachedNotebookPath = published.path;
  if (published.reused) {
    console.log(`📓 No edit access to ${NOTEBOOK_FOLDER}; using the notebook the installer published`);
    return { path: cachedNotebookPath, republished: false };
  }

  const newFp = getBundledNotebookFingerprint();
  if (newFp) {
    try {
      fs.writeFileSync(NOTEBOOK_PUBLISH_SIG_FILE, newFp, 'utf8');
    } catch (e) {
      console.warn('Could not write notebook publish signature:', e.message || e);
    }
  }

  console.log(`✅ Notebook published: ${cachedNotebookPath}`);
  return { path: cachedNotebookPath, republished: true };
}

// ═══════════════════════════════════════════════════
//  Service Principal OAuth2 Token
// ═══════════════════════════════════════════════════

// SEC-15 (c23): a local-development helper. A Databricks App (policy enforced) does not register it at all.
if (!policyEnforced()) {
app.post('/api/auth/sp-token', async (req, res) => {
  try {
    const { client_id, client_secret, tenant_id, databricks_host } = req.body;
    if (!client_id || !client_secret || !tenant_id || !databricks_host) {
      return res.status(400).json({ error: 'client_id, client_secret, tenant_id, and databricks_host required.' });
    }

    // Azure AD OAuth2 client credentials flow
    const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(String(tenant_id))}/oauth2/v2.0/token`;
    // The scope for Databricks is the host + /.default
    const scope = `${databricks_host.replace(/\/$/, '')}/.default`;

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id,
      client_secret,
      scope,
    });

    const resp = await fetchWithin(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    }, { label: 'The Azure sign-in token request' });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error(`SP token failed (${resp.status})`); // SEC-15 (c23): never the error body, it can echo the caller's credentials
      return res.status(resp.status).json({ error: apiRefusalText('get a sign-in token', resp.status, errText) });
    }

    const data = await resp.json();
    console.log('✅ SP token obtained successfully');
    res.json({ access_token: data.access_token, expires_in: data.expires_in });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});
}

// ═══════════════════════════════════════════════════
//  Workspace File Operations (list & download artifacts)
// ═══════════════════════════════════════════════════

function normalizeWorkspaceApiPath(input) {
  if (!input || typeof input !== 'string') return '';
  const segments = input.trim().split('/').filter(Boolean);
  return segments.length ? `/${segments.join('/')}` : '/';
}

/**
 * Databricks workspace REST expects repo paths under /Workspace/... for GCP/AWS.
 * Try normalized path, then /Workspace{path} when path is /Shared, /Users, /Repos, /demos, etc.
 */
function workspaceApiPathCandidates(input) {
  const n = normalizeWorkspaceApiPath(input);
  const out = [];
  const add = (x) => {
    const y = normalizeWorkspaceApiPath(x);
    if (y && !out.includes(y)) out.push(y);
  };
  add(n);
  if (n.startsWith('/Volumes/')) return out;
  if (!n.startsWith('/Workspace')) add(`/Workspace${n}`);
  if (n.startsWith('/Workspace/')) {
    const stripped = n.slice('/Workspace'.length) || '/';
    add(stripped);
  }
  return out;
}

app.get('/api/workspace/list', rejectUnsafeQueryPath, requireToken, async (req, res) => {
  try {
    const rawPath = req.query.path;
    const candidates = workspaceApiPathCandidates(rawPath);
    let lastErr = 'not found';
    let lastStatus = 404;

    for (const wsPath of candidates) {
      // Handle Volumes paths via Files API
      if (wsPath.startsWith('/Volumes/')) {
        const response = await dbFetch(req.dbHost, req.dbToken, fsApiPath('directories', wsPath));
        if (!response.ok) {
          lastStatus = response.status;
          const refusalBody = await response.text();
          logApiBody('List folder', response.status, refusalBody);
          lastErr = apiRefusalText('list that folder', response.status, refusalBody);
          continue;
        }
        const data = await response.json();
        const contents = (data.contents || []).map(f => ({
          path: f.path,
          name: f.name || f.path.split('/').pop(),
          is_directory: f.is_directory || false,
          file_size: f.file_size || 0,
          modified_at: f.last_modified || 0,
        }));
        return res.json({ files: contents, resolved_path: wsPath });
      }

      const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.0/workspace/list?path=${encodeURIComponent(wsPath)}`);
      if (!response.ok) {
        lastStatus = response.status;
        const refusalBody = await response.text();
        logApiBody('List folder', response.status, refusalBody);
        lastErr = apiRefusalText('list that folder', response.status, refusalBody);
        continue;
      }
      const data = await response.json();
      const files = (data.objects || []).map(o => ({
        path: o.path,
        name: o.path.split('/').pop(),
        is_directory: o.object_type === 'DIRECTORY',
        object_type: o.object_type,
        file_size: o.size || 0,
        modified_at: o.modified_at || 0,
      }));
      return res.json({ files, resolved_path: wsPath });
    }

    // C94-REVIEW-CONSOLE-ERRS: a page that only probes where a run's folder may be (optional=1) gets an empty 200 for a folder that is not there, so the probe is no console 404.
    if (req.query.optional === '1' && lastStatus === 404) return res.json({ files: [], resolved_path: null, missing: true });
    return PM_ERROR.sendFailure(res, lastStatus, lastErr, { tried: candidates });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/workspace/export', rejectUnsafeQueryPath, requireToken, async (req, res) => {
  try {
    const rawPath = req.query.path;
    const candidates = workspaceApiPathCandidates(rawPath);
    const baseName = (normalizeWorkspaceApiPath(rawPath).split('/').pop() || 'file');
    let lastErr = 'not found';
    let lastStatus = 404;

    for (const wsPath of candidates) {
      if (wsPath.startsWith('/Volumes/')) {
        const response = await dbFetch(req.dbHost, req.dbToken, fsApiPath('files', wsPath));
        if (!response.ok) {
          lastStatus = response.status;
          const refusalBody = await response.text();
          logApiBody('Read file', response.status, refusalBody);
          lastErr = apiRefusalText('read that file', response.status, refusalBody);
          continue;
        }
        res.setHeader('Content-Disposition', attachmentHeader(baseName));
        return res.send(Buffer.from(await response.arrayBuffer()));
      }

      const fileName = wsPath.split('/').pop() || baseName;

      const resp1 = await dbFetch(req.dbHost, req.dbToken, `/api/2.0/workspace/export?path=${encodeURIComponent(wsPath)}&format=AUTO`);
      if (resp1.ok) {
        const contentType = resp1.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await resp1.json();
          if (data.content) {
            const buffer = Buffer.from(data.content, 'base64');
            res.setHeader('Content-Disposition', attachmentHeader(fileName));
            return res.send(buffer);
          }
        }
        const buffer = Buffer.from(await resp1.arrayBuffer());
        res.setHeader('Content-Disposition', attachmentHeader(fileName));
        return res.send(buffer);
      }

      const resp2 = await dbFetch(req.dbHost, req.dbToken, `/api/2.0/workspace/export?path=${encodeURIComponent(wsPath)}&direct_download=true`);
      if (resp2.ok) {
        res.setHeader('Content-Disposition', attachmentHeader(fileName));
        return res.send(Buffer.from(await resp2.arrayBuffer()));
      }
      lastStatus = resp2.status;
      const refusalBody = await resp2.text();
      logApiBody('Read file', resp2.status, refusalBody);
      lastErr = apiRefusalText('read that file', resp2.status, refusalBody);
    }

    return PM_ERROR.sendFailure(res, lastStatus, lastErr, { tried: candidates });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Basic endpoints
// ═══════════════════════════════════════════════════

// SEC-14 (c23): inside a Databricks App the platform probe has no sign-in, so a request with no signed-in person gets a bare ok and no settings.
app.get('/api/health', async (req, res) => {
  if (policyEnforced() && !RP.forwardedPerson(req.headers)) return res.json({ ok: true, status: 'ok' });
  const managerCheckNow = await currentManagerCheck(req).catch((err) => ({ check: `go/inspire could not check who manages its ${IMPLEMENT_OUTPUT_LABELS.app}: ${err.message}`, manager: null }));
  const hasBundledNotebook = fs.existsSync(BUNDLED_NOTEBOOK_PATH);
  const host = resolveHost(req);
  const forwardedToken = forwardedTokenOf(req);
  const syncToken = getToken(req);
  const platformAuth = hasDatabricksPlatformAuth();
  res.json({
    status: 'ok',
    agentVersion: inspireReleaseLabel(),
    build: BUILD_INFO,
    host: host ? host.replace(/https?:\/\//, '').split('.')[0] + '...' : 'not configured',
    hostFull: host || 'NOT SET',
    hostConfigured: !!host,
    hasBundledDbc: hasBundledNotebook,
    hasServiceToken: !!SERVICE_TOKEN,
    /** True when env has DATABRICKS_TOKEN and/or SP OAuth creds (Databricks App service principal). */
    hasPlatformAuth: platformAuth,
    /** Present when the Apps proxy attaches a user access token (delegated auth). */
    hasUserToken: !!forwardedToken,
    // Do not treat “DATABRICKS_HOST in local .env” as a Databricks App — that skips the PAT wizard incorrectly.
    isDatabricksApp:
      !!forwardedToken ||
      (!!DATABRICKS_HOST && hasDatabricksPlatformAuth() && process.env.NODE_ENV === 'production'),
    hasForwardedToken: !!forwardedToken,
    resolvedTokenSource: syncToken === SERVICE_TOKEN && SERVICE_TOKEN ? 'DATABRICKS_TOKEN' : syncToken === spTokenCache && spTokenCache ? 'SP_OAUTH' : forwardedToken && syncToken ? 'x-forwarded-access-token' : syncToken ? 'header' : 'NONE',
    hasSpCredentials: !!(SP_CLIENT_ID && SP_CLIENT_SECRET),
    spTokenCached: spOAuthTokenStillFresh(),
    /** Confirms this server build exposes the Route-1 Genie regen API (POST). */
    hasGenerateGenieEndpoint: true,
    manager_check: managerCheckNow.check,
    manager: managerCheckNow.manager,
    envVars: {
      DATABRICKS_HOST: DATABRICKS_HOST ? 'set' : 'NOT SET',
      DATABRICKS_TOKEN: SERVICE_TOKEN ? 'set' : 'NOT SET',
      DATABRICKS_CLIENT_ID: process.env.DATABRICKS_CLIENT_ID ? 'set (runtime)' : 'NOT SET',
      DATABRICKS_CLIENT_SECRET: process.env.DATABRICKS_CLIENT_SECRET ? 'set (runtime)' : 'NOT SET',
      SP_CLIENT_ID_resolved: SP_CLIENT_ID ? 'set' : 'NOT SET',
      SP_CLIENT_SECRET_resolved: SP_CLIENT_SECRET ? 'set' : 'NOT SET',
      INSPIRE_WAREHOUSE_ID: DEFAULT_WAREHOUSE_ID || 'NOT SET',
      INSPIRE_DATABASE: DEFAULT_INSPIRE_DB || 'NOT SET',
      NOTEBOOK_PATH: DEFAULT_NOTEBOOK_PATH || 'NOT SET',
    },
  });
});

/** Quick workspace reachability check (runs as the App's own identity: the static token or the service principal). */
app.get('/api/connection-test', appRequiresToken, async (req, res) => {
  let host = String(DATABRICKS_HOST || '').replace(/\/+$/, '');
  if (host && !host.startsWith('http')) host = `https://${host}`;
  const token = await appOwnToken();
  if (!host || !token) {
    return res.json({
      ok: false,
      error: 'Set DATABRICKS_HOST and either DATABRICKS_TOKEN or the service principal (SP_CLIENT_ID and SP_CLIENT_SECRET) in .env',
    });
  }
  try {
    const whResp = await dbFetch(host, token, '/api/2.0/sql/warehouses');
    const whJson = await whResp.json();
    if (!whResp.ok) {
      return res.json({
        ok: false,
        error: whJson.message || `HTTP ${whResp.status}`,
        hint: 'Regenerate your PAT or check workspace URL',
      });
    }
    const warehouses = whJson.warehouses || [];
    const configured = DEFAULT_WAREHOUSE_ID;
    const match = warehouses.find(
      (w) => w.id === configured || String(w.id).replace(/-/g, '') === String(configured).replace(/-/g, ''),
    );
    return res.json({
      ok: true,
      warehouse_count: warehouses.length,
      configured_warehouse_id: configured || null,
      configured_warehouse_valid: configured ? !!match : null,
      configured_warehouse_name: match?.name || null,
      sample_warehouses: warehouses.slice(0, 5).map((w) => ({ id: w.id, name: w.name, state: w.state })),
    });
  } catch (e) {
    return res.json({ ok: false, error: e.message });
  }
});

// Pre-configured defaults (injected by the installer notebook via app.yaml env vars)
app.get('/api/defaults', appRequiresToken, async (req, res) => {
  const host = resolveHost(req);
  // SEC-14 (c23): the installer's data catalogs go to App managers only.
  // The two permission reads are cached per person for 60 s and bounded to a quarter of the picker budget; past it the answer is pending.
  const managerRead = await answeredWithin(managerCached(req), pickerBudgetMs() / 4, null);
  const manager = managerRead === true;
  // In Databricks Apps, DATABRICKS_HOST may be just the hostname — normalize
  let fullHost = host;
  if (fullHost && !fullHost.startsWith('http')) fullHost = `https://${fullHost}`;
  const platformAuth = hasDatabricksPlatformAuth();
  // Local dev / App: skip Setup Wizard when server has platform auth + host + warehouse + tracking DB.
  const envSkipsSetupWizard = !!(platformAuth && fullHost && DEFAULT_WAREHOUSE_ID && DEFAULT_INSPIRE_DB);
  res.json({
    agentVersion: inspireReleaseLabel(),
    releaseLabel: inspireReleaseDisplayLabel(),
    databricksHost: fullHost || '',
    warehouseId: DEFAULT_WAREHOUSE_ID,
    inspireDatabase: DEFAULT_INSPIRE_DB,
    canManage: manager,
    ...(manager ? { installerDataCatalogs: INSTALLER_DATA_CATALOGS } : {}),
    ...(managerRead === null ? { managerPending: true } : {}),
    notebookPath: DEFAULT_NOTEBOOK_PATH,
    isDatabricksApp:
      !!DATABRICKS_HOST && platformAuth && process.env.NODE_ENV === 'production',
    autoSetup: process.env.INSPIRE_AUTO_SETUP === 'true',
    /** Literal DATABRICKS_TOKEN in env (optional when SP OAuth creds are used instead). */
    hasServiceToken: !!SERVICE_TOKEN,
    /** True when the Node server can call Databricks APIs without a browser PAT (token or SP OAuth). */
    hasServerPlatformAuth: platformAuth,
    envSkipsSetupWizard,
    [MODEL_CHECK_ROUTE.field]: modelAccessRecord,
    features: {
      demoDataApi: true,
      demoDataUi: getFrontendBuildInfo().hasDemoDataUi,
    },
    frontendBuild: getFrontendBuildInfo(),
    build: BUILD_INFO,
  });
});

// ═══════════════════════════════════════════════════
//  Setup Verification — validates all prerequisites
// ═══════════════════════════════════════════════════
app.post('/api/setup/verify', async (req, res) => {
  if (SP_CLIENT_ID && SP_CLIENT_SECRET && (!spTokenCache || Date.now() >= spTokenExpiry - 120000)) {
    try {
      await refreshSpToken();
    } catch { /* ignore */ }
  }
  const token = getToken(req);
  const host = resolveHost(req);
  const { warehouse_id, inspire_database } = req.body || {};

  const checks = {
    workspace: { ok: false, message: '' },
    auth: { ok: false, message: '' },
    warehouse: { ok: false, message: '' },
    catalog: { ok: false, message: '' },
    notebook: { ok: false, message: '' },
  };

  // 1. Workspace connectivity
  try {
    if (!host) throw new Error('No Databricks host configured');
    const resp = await fetchWithin(`${host}/api/2.0/clusters/spark-versions`, {
      headers: { Authorization: `Bearer ${token || 'invalid'}` },
    }, { label: `The workspace ${host}` });
    checks.workspace = { ok: resp.status !== 0, message: resp.ok ? host : `Host reachable but returned ${resp.status}` };
  } catch (err) {
    checks.workspace = { ok: false, message: `Cannot reach ${host || 'no host'}: ${err.message}` };
  }

  // 2. Authentication
  if (token && host) {
    try {
      const resp = await dbFetch(host, token, SCIM_ME_PATH);
      if (resp.ok) {
        const me = await resp.json();
        checks.auth = { ok: true, message: `The go/inspire App connects as ${me.displayName || me.userName || 'its own identity'}` };
      } else {
        checks.auth = { ok: false, message: `Token invalid (${resp.status})` };
      }
    } catch (err) {
      checks.auth = { ok: false, message: err.message };
    }
  } else {
    checks.auth = { ok: false, message: token ? 'No host configured' : 'No token provided' };
  }

  // 3. Warehouse access
  if (checks.auth.ok && warehouse_id) {
    try {
      const resp = await dbFetch(host, token, `/api/2.0/sql/warehouses/${encodeURIComponent(String(warehouse_id))}`);
      if (resp.ok) {
        const wh = await resp.json();
        checks.warehouse = { ok: true, message: `${wh.name} (${wh.state})`, state: wh.state };
      } else {
        checks.warehouse = { ok: false, message: `Cannot access warehouse ${warehouse_id}` };
      }
    } catch (err) {
      checks.warehouse = { ok: false, message: err.message };
    }
  } else if (!warehouse_id) {
    checks.warehouse = { ok: false, message: 'No warehouse selected' };
  }

  // 4. Catalog/database access
  if (checks.auth.ok && inspire_database) {
    try {
      const parts = inspire_database.split('.');
      if (parts.length !== 2) throw new Error('Format must be catalog.schema');
      const [catalog, schema] = parts;
      // Test catalog access
      const catResp = await dbFetch(host, token, `/api/2.1/unity-catalog/catalogs/${encodeURIComponent(catalog)}`);
      if (!catResp.ok) throw new Error(`Cannot access catalog "${catalog}"`);
      // Test schema access or creation
      const schResp = await dbFetch(host, token, `/api/2.1/unity-catalog/schemas/${encodeURIComponent(catalog)}.${encodeURIComponent(schema)}`);
      if (schResp.ok) {
        checks.catalog = { ok: true, message: `${inspire_database} exists and accessible` };
      } else {
        // Schema doesn't exist — check if we can create it
        checks.catalog = { ok: true, message: `Catalog "${catalog}" accessible. Schema "${schema}" will be created on first run.` };
      }
    } catch (err) {
      checks.catalog = { ok: false, message: err.message };
    }
  } else if (!inspire_database) {
    checks.catalog = { ok: false, message: 'No inspire database specified' };
  }

  // 5. Notebook bundle
  const hasNotebook = fs.existsSync(BUNDLED_NOTEBOOK_PATH);
  checks.notebook = { ok: hasNotebook, message: hasNotebook ? 'Notebook bundle found' : 'Notebook file not found, so notebook publish will fail' };

  const allOk = Object.values(checks).every(c => c.ok);
  res.json({ ok: allOk, checks });
});

// Create inspire database schema if it doesn't exist
app.post('/api/setup/create-database', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id } = req.body;
    if (!inspire_database || !warehouse_id) return res.status(400).json({ error: 'inspire_database and warehouse_id required' });
    const parts = inspire_database.split('.');
    if (parts.length !== 2) return res.status(400).json({ error: 'Format: catalog.schema' });
    const [catalog, schema] = parts;

    await executeSql(req.dbHost, req.dbToken, warehouse_id, createPlaceSql(catalog, schema));
    res.json({ ok: true, message: `Schema ${inspire_database} ready` });
  } catch (err) {
    res.status(PM_ERROR.failureStatus(err)).json({ ok: false, ...PM_ERROR.failureBody(res, err.message) });
  }
});

// Auto-publish and return the notebook path
app.get('/api/notebook', requireToken, async (req, res) => {
  try {
    const found = await findPublishedNotebook(req.dbHost, req.dbToken);
    res.json({ path: found || '', published: Boolean(found) });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.post('/api/notebook/republish', requireToken, async (req, res) => {
  try {
    cachedNotebookPath = '';
    const { path: nbPath, republished } = await ensureNotebookPublished(req.dbHost, req.dbToken, true);
    res.json({ path: nbPath, republished });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/me', requireToken, async (req, res) => {
  try {
    const own = await jsonOf(dbFetch, req.dbHost, (await appOwnToken()) || req.dbToken, SCIM_ME_PATH);
    const appIdentity = {
      username: String(own.data.userName || own.data.applicationId || '').trim(),
      displayName: String(own.data.displayName || '').trim(),
      about: 'the identity the go/inspire App uses to call Databricks',
    };
    const person = await personOf(req);
    if (person.error) return PM_ERROR.sendFailure(res, person.error.status || 502, person.error.message, { source: ME_SOURCES[person.source] || person.source });
    if (!person.username && policyEnforced()) {
      return res.status(401).json({ error: 'The Databricks Apps proxy sent no signed-in person, so go/inspire cannot tell who you are.' });
    }
    res.json({ person: { ...meResponse(person), source: ME_SOURCES[person.source] || person.source }, app: appIdentity });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Unity Catalog browsing
// ═══════════════════════════════════════════════════

const truncatedByRest = (restCut, byName, countAfterRest) => restCut && byName.size === countAfterRest;

// REQ-803 R3: one check reads a securable's effective permissions once, however many of its stages ask (an answer that is not ok is not kept).
function effectiveOnce(req) {
  const kept = req.effectiveReads || (req.effectiveReads = new Map());
  return (host, token, apiPath, options) => {
    if (options || !apiPath.includes('/effective-permissions/')) return dbFetch(host, token, apiPath, options);
    const k = `${token}|${apiPath}`;
    if (!kept.has(k)) {
      kept.set(k, dbFetch(host, token, apiPath).then(async (r) => ({ ok: r.ok, status: r.status, text: await r.text() })).catch((e) => { kept.delete(k); throw e; }));
      kept.get(k).then((r) => { if (!r.ok) kept.delete(k); }, () => {});
    }
    return kept.get(k).then(({ status, text }) => new Response(text, { status }));
  };
}

// REQ-420: the catalogs the App's service principal can read right now, or null when it cannot be asked. `listing` is the catalog
// list the person's own token read, the only list the App checks.
async function appCatalogGrants(req, listing = null, until = 0, only = null, ahead = null) {
  const token = await appOwnToken();
  if (!token) return null;
  // SEC-02 (F5): the App never lists catalogs for a person's pick; a listing the person's own token produced is the one that is checked.
  return spGrantedCatalogs(effectiveOnce(req), req.dbHost, token, SP_CLIENT_ID, listing, until, only, ahead);
}

// REQ-471: the grant reads of appCatalogGrants, started page by page while the catalogs are still being listed (null when the App has no credential).
async function appGrantsAhead(req) {
  const token = await appOwnToken();
  // the App's own grants (heldOn reads, REQ-420), read ahead of the listing
  return token ? readAhead(effectiveOnce(req), req.dbHost, token, SP_CLIENT_ID) : null;
}

// REQ-521: "Show everything" also lists the objects the person may only browse, each marked readable:false.
const wantsUnreadable = (req) => ['1', 'true'].includes(String(req.query.include_unreadable || '').toLowerCase());

// One picker request ends inside this budget (the Apps proxy cuts at about 60 s): what is read by then is answered, labelled partial.
// REQ-471: after the catalogs are listed the grant reads get this long; a catalog not read by then is listed without the go/inspire state.
const grantWaitMs = () => (Number(process.env.INSPIRE_GRANT_WAIT_MS) > 0 ? Number(process.env.INSPIRE_GRANT_WAIT_MS) : 3000);
const pickerBudgetMs = () => (Number(process.env.INSPIRE_PICKER_BUDGET_MS) > 0 ? Number(process.env.INSPIRE_PICKER_BUDGET_MS) : 40000);
const PICKER_PARTIAL = { partial: true, partial_note: 'Stopped at the time budget: which catalogs and schemas go/inspire can read is not known yet. Try again in a minute.' };

app.get('/api/catalogs', requireToken, async (req, res) => {
  try {
    const token = req.dbToken;
    const warehouseId = String(req.query.warehouse_id || '').trim();
    const showUnreadable = wantsUnreadable(req);
    // RC11KF-K07-01: the listing, the SQL fallback and the grant probes share ONE budget (each call alone may run 120 s), and probes stop when it ends.
    const deadline = Date.now() + pickerBudgetMs();
    const LATE = Symbol('late');
    let raw = [];
    let restCut = false;
    let restErr = null;
    // REQ-471: the App's grant reads start page by page while the catalogs are still being listed (hundreds of catalogs list ~60 at a time).
    const ahead = await appGrantsAhead(req);
    try {
      const listed = await answeredWithin(listCatalogs(dbFetch, req.dbHost, token, { browse: showUnreadable, onPage: ahead && ahead.onPage }), pickerBudgetMs(), LATE);
      if (listed === LATE) throw new Error('the catalog list passed the time budget');
      ({ items: raw, truncated: restCut } = listed);
    } catch (e) {
      restErr = e.message || String(e);
      console.warn(`   ⚠️ UC REST catalogs failed: ${restErr}`);
    }
    const byName = new Map();
    for (const c of raw) {
      if (c && c.name && !String(c.name).startsWith('__')) {
        byName.set(c.name, {
          name: c.name,
          comment: c.comment || '',
          owner: c.owner || '',
          ...(showUnreadable ? { readable: c.browse_only !== true } : {}),
        });
      }
    }
    const countAfterRest = byName.size;
    if (warehouseId && (restErr || restCut || !raw.length)) {
      const sqlNames = await answeredOrCancelled((signal) => listCatalogNamesSql(req.dbHost, token, warehouseId, signal), Math.max(deadline - Date.now(), 0), []);
      for (const name of sqlNames) {
        if (!byName.has(name) && !String(name).startsWith('__')) {
          byName.set(name, { name, comment: '', owner: '', ...(showUnreadable ? { readable: true } : {}) });
        }
      }
    }
    const allCatalogs = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
    // REQ-521: an unreadable catalog skips the App-grant check (the person must get access first) and carries no `partial`.
    const catalogs = showUnreadable ? allCatalogs.filter((c) => c.readable) : allCatalogs;
    const unreadableCatalogs = showUnreadable ? allCatalogs.filter((c) => !c.readable) : [];
    const withUnreadable = (list) => (unreadableCatalogs.length ? [...list, ...unreadableCatalogs].sort((a, b) => a.name.localeCompare(b.name)) : list);
    let source = 'none';
    if (raw.length > 0 && byName.size > countAfterRest) source = 'rest+sql';
    else if (raw.length > 0) source = 'rest';
    else if (catalogs.length > 0) source = 'sql';
    console.log(`   📚 catalogs: REST=${raw.length} merged=${catalogs.length} warehouse=${warehouseId ? 'yes' : 'no'} (${source})`);
    // REQ-420: the App reads as its own service principal, so the list is the catalogs the person sees that the principal can read now.
    // REQ-522: the browse-only catalogs are checked too, for their App state only.
    const grantUntil = Math.min(deadline, Date.now() + grantWaitMs());
    const grantRead = await answeredWithin(appCatalogGrants(req, { items: allCatalogs, truncated: restCut }, grantUntil, null, ahead), Math.max(deadline - Date.now(), 0), LATE);
    const spent = grantRead === LATE || Boolean(grantRead && grantRead.cut && grantUntil === deadline);
    const granted = spent ? null : grantRead;
    if (spent) console.warn('   catalogs: the grant reads passed the time budget; listing without the go/inspire state');
    if (granted) {
      const offered = grantedCatalogList(catalogs, granted);
      // SEC-18: `picked` (comma-separated catalog names) narrows the ask to the catalogs the person is asking about.
      const picked = String(req.query.picked || '').split(',').map((n) => n.trim()).filter(Boolean);
      const permission = partialPermission(offered, SP_CLIENT_ID, picked.length ? picked : null);
      const browseOnly = unreadableCatalogs.map((c) => inspireStateOf(c, granted));
      return res.json({ catalogs: [...offered, ...browseOnly].sort((a, b) => a.name.localeCompare(b.name)), source, spGrants: true, truncated: truncatedByRest(restCut, byName, countAfterRest),
        ...(permission ? { permissions: [permission] } : {}) });
    }
    res.json({
      catalogs: withUnreadable(catalogs).map((c) => ({ ...c, inspire_readable: null })),
      source,
      truncated: restCut && byName.size === countAfterRest,
      restError: restErr && catalogs.length === 0 ? restErr : undefined,
      ...(spent ? PICKER_PARTIAL : {}),
    });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

const restFailureStatus = (err) => ([401, 403, 404, 429].includes(Number(err && err.status)) ? Number(err.status) : 502);

app.get('/api/catalogs/:catalog/schemas', requireToken, async (req, res) => {
  try {
    const { catalog } = req.params;
    const token = req.dbToken;
    const warehouseId = String(req.query.warehouse_id || '').trim();
    const showUnreadable = wantsUnreadable(req);
    let raw = [];
    let restCut = false;
    let restErr = null;
    let restStatus = 502;
    try {
      ({ items: raw, truncated: restCut } = await listSchemas(dbFetch, req.dbHost, token, catalog, { browse: showUnreadable }));
    } catch (e) {
      restErr = e.message || String(e);
      restStatus = restFailureStatus(e);
      console.warn(`   ⚠️ UC REST schemas failed for ${catalog}: ${restErr}`);
    }
    const byKey = new Map();
    for (const s of raw) {
      if (!s) continue;
      const full = s.full_name || `${catalog}.${s.name}`;
      byKey.set(full, {
        name: s.name,
        full_name: full,
        comment: s.comment || '',
        ...(showUnreadable ? { readable: s.browse_only !== true } : {}),
      });
    }
    const countAfterRest = byKey.size;
    // REQ-387 / C68-DATA-EXPAND-SCHEMAS: SHOW SCHEMAS is always merged when a warehouse is set, but never holds the answer past the picker budget (a cold warehouse takes minutes).
    // REQ-0843: one budget covers the whole expand (SHOW SCHEMAS, then the state probe), as the catalog list does; REQ-0844: a SHOW SCHEMAS past it is cancelled.
    const deadline = Date.now() + pickerBudgetMs();
    if (warehouseId) {
      const sqlRows = await answeredOrCancelled((signal) => listSchemasSql(req.dbHost, token, warehouseId, catalog, signal), pickerBudgetMs(), []);
      for (const row of sqlRows) {
        const k = row.full_name || `${catalog}.${row.name}`;
        if (!byKey.has(k)) byKey.set(k, showUnreadable ? { ...row, readable: true } : row);
      }
    }
    // A use case's own result schema (`_inspire_<business>_<use case>`) is not the person's data (REQ-387): the one rule, inspireOwnObjects.js.
    // The state schema (INSPIRE_DATABASE: __inspire_session, __inspire_step, __inspire_run_plans) is Inspire's own too, by the configured name.
    const stateSchema = String(DEFAULT_INSPIRE_DB || '').trim().replace(/`/g, '').toLowerCase();
    const schemas = [...byKey.values()].filter((s) => !isInspireOwnSchema(s.full_name) && String(s.full_name).toLowerCase() !== stateSchema).sort((a, b) => a.full_name.localeCompare(b.full_name));
    console.log(`   📂 schemas ${catalog}: REST=${raw.length} merged=${schemas.length}`);
    if (raw.length === 0 && schemas.length === 0 && restErr) {
      return PM_ERROR.sendFailure(res, restStatus, restErr);
    }
    const read = await answeredWithin(schemaInspireStates(dbFetch, req.dbHost, await appOwnToken().catch(() => ''), SP_CLIENT_ID, catalog, schemas, PICKER_PROBE_CAP), Math.max(deadline - Date.now(), 0), null);
    const states = read || new Map();
    const withState = schemas.map((s) => ({ ...s, inspire_readable: states.has(s.full_name) ? states.get(s.full_name) : null }));
    res.json({ schemas: withState, count: withState.length, truncated: restCut && byKey.size === countAfterRest, ...(read ? {} : PICKER_PARTIAL) });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/tables/:catalog/:schema', requireToken, async (req, res) => {
  try {
    const { catalog, schema } = req.params;
    // SEC-01 (W4): the person's own sign-in lists the tables, so the person sees only what they can see.
    // SEC-02 (F5): a person route, so req.dbToken is the person's token (401 without one); there is no fallback to the App's token.
    const personToken = req.dbToken;
    const token = personToken;
    const warehouseId = String(req.query.warehouse_id || '').trim();
    const showUnreadable = wantsUnreadable(req);
    let raw = [];
    let restCut = false;
    let restErr = null;
    let restStatus = 502;
    let hiddenMetricViews = [];
    try {
      ({ items: raw, truncated: restCut, metricViews: hiddenMetricViews } = await listTables(dbFetch, req.dbHost, token, catalog, schema, { browse: showUnreadable }));
    } catch (e) {
      restErr = e.message || String(e);
      restStatus = restFailureStatus(e);
      console.warn(`   ⚠️ UC REST tables failed for ${catalog}.${schema}: ${restErr}`);
    }
    const mapRow = (t) => ({
      name: t.name,
      full_name: t.full_name || `${catalog}.${schema}.${t.name}`,
      catalog_name: t.catalog_name || catalog,
      schema_name: t.schema_name || schema,
      table_type: t.table_type,
      data_source_format: t.data_source_format || '',
      updated_at: t.updated_at ? new Date(t.updated_at).toISOString() : null,
      created_at: t.created_at ? new Date(t.created_at).toISOString() : null,
      comment: t.comment || '',
      owner: t.owner || '',
      columns: (t.columns || []).length,
      ...(showUnreadable ? { readable: t.browse_only !== true } : {}),
    });
    const byKey = new Map();
    for (const t of raw) {
      if (!t || !t.name) continue;
      const row = mapRow(t);
      byKey.set(row.full_name, row);
    }
    const countAfterRest = byKey.size;
    let leftOut = 0;
    // The metric views left out of this list, by full name (Data Management names them in one line; they cannot be filtered).
    const metricViews = new Set(hiddenMetricViews);
    if (warehouseId) {
      const listed = await listTablesSql(req.dbHost, token, warehouseId, catalog, schema,
        new Set([...byKey.keys(), ...hiddenMetricViews]));
      leftOut = listed.leftOut;
      for (const name of listed.metricViews) metricViews.add(`${catalog}.${schema}.${name}`);
      const hidden = new Set(hiddenMetricViews);
      for (const row of listed.rows) {
        if (!byKey.has(row.full_name) && !hidden.has(row.full_name)) byKey.set(row.full_name, row);
      }
    }
    // Inspire's own tables and views are not the person's data (REQ-387): the one rule, inspireOwnObjects.js.
    const allTables = [...byKey.values()].filter((t) => !isInspireOwnName(t.full_name)).sort((a, b) => a.full_name.localeCompare(b.full_name));
    // REQ-521: a browse-only table is never probed (the person cannot read it); it is listed after the probe as readable:false.
    const unreadableTables = allTables.filter((t) => t.readable === false);
    let tables = showUnreadable ? allTables.filter((t) => t.readable !== false) : allTables;
    const probeWarehouse = warehouseId || DEFAULT_WAREHOUSE_ID;
    const spToken = await appOwnToken().catch(() => '');
    const probeTable = async (tok, name) => {
      try {
        const probe = tableProbeStatement(name);
        await executeSql(req.dbHost, tok, probeWarehouse, probe.sql, probe.parameters);
        return true;
      } catch (err) {
        // REQ-825: a listed table that is "not found" for the person (no USE SCHEMA) is not readable by them; for the App token it keeps today's reading.
        const reason = tableAccessReason(name, err && err.message);
        return tok === personToken ? false : reason !== 'no read access'; // the person's probe is proven only by success: an unrecognised error is not readable
      }
    };
    if (personToken && probeWarehouse && tables.length) {
      tables = await pickableRows(tables, { personToken, spToken, readable: probeTable });
    }
    // REQ-522: a browse-only table is probed with the App token only (never the person's), inside the same cap.
    const spared = Math.max(0, PICKER_PROBE_CAP - tables.length);
    const browseOnlyTables = await Promise.all(unreadableTables.map(async (t, i) => ({ ...t,
      inspire_readable: spToken && probeWarehouse && i < spared ? await probeTable(spToken, t.full_name) : null })));
    tables = tables.map((t) => ('inspire_readable' in t ? t : { ...t, inspire_readable: null }));
    if (browseOnlyTables.length) tables = [...tables, ...browseOnlyTables].sort((a, b) => a.full_name.localeCompare(b.full_name));
    console.log(`   📋 tables ${catalog}.${schema}: REST=${raw.length} merged=${tables.length}`);
    if (raw.length === 0 && tables.length === 0 && restErr) {
      return PM_ERROR.sendFailure(res, restStatus, restErr);
    }
    // Tables past the probe cap are not listed: the count says how many, so the picker can name them (nothing is lost silently).
    res.json({ tables, count: tables.length, truncated: restCut && byKey.size === countAfterRest,
      metric_views: [...metricViews].sort(),
      ...(leftOut ? { left_out: { count: leftOut, schema: `${catalog}.${schema}` } } : {}) });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  SQL Warehouses & Clusters
// ═══════════════════════════════════════════════════

app.get('/api/warehouses', requireToken, async (req, res) => {
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, '/api/2.0/sql/warehouses');
    if (!response.ok) {
      const action = 'list the SQL warehouses';
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }
    const data = await response.json();
    const warehouses = (data.warehouses || []).map(w => ({
      id: w.id,
      name: w.name,
      state: w.state,
      cluster_size: w.cluster_size,
    }));
    res.json({ warehouses });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Publish notebook (DBC upload)
// ═══════════════════════════════════════════════════

app.post('/api/publish', requireToken, async (req, res) => {
  try {
    const { destination_path } = req.body;
    const problem = workspacePathProblem('destination_path', destination_path);
    if (problem) return res.status(400).json({ error: problem });

    // destination_path is the folder the split agent is published into (both notebooks and inspire_lib.py)
    let notebookPath;
    try {
      ({ path: notebookPath } = await publishAgent({ dbFetch, host: req.dbHost, token: req.dbToken, folder: agentFolderOf(destination_path), dir: APP_DIR }));
    } catch (e) {
      if (e.code === 'ENOENT') return res.status(404).json({ error: 'Bundled notebook file not found on server.' });
      const action = 'publish the notebook';
      logApiBody(action, 500, e.message);
      return PM_ERROR.sendFailure(res, 500, apiRefusalText(action, 500, e.message));
    }

    console.log(`✅ Published notebook to: ${destination_path}, notebook: ${notebookPath}`);
    res.json({ success: true, path: notebookPath, folder_path: agentFolderOf(destination_path) });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.post('/api/publish/upload', requireToken, upload.single('file'), async (req, res) => {
  try {
    const { destination_path } = req.body;
    const problem = workspacePathProblem('destination_path', destination_path);
    if (problem) return res.status(400).json({ error: problem });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    const base64Content = req.file.buffer.toString('base64');
    const ext = path.extname(req.file.originalname).toLowerCase();
    let format = 'DBC';
    if (ext === '.py') format = 'SOURCE';
    else if (ext === '.ipynb') format = 'JUPYTER';

    if (format === 'DBC') {
      try {
        await dbFetch(req.dbHost, req.dbToken, '/api/2.0/workspace/delete', {
          method: 'POST',
          body: JSON.stringify({ path: destination_path, recursive: true }),
        });
      } catch (_) {}
    }

    const response = await dbFetch(req.dbHost, req.dbToken, '/api/2.0/workspace/import', {
      method: 'POST',
      body: JSON.stringify({
        path: destination_path,
        format,
        content: base64Content,
        ...(format !== 'DBC' ? { overwrite: true } : {}),
        ...(format === 'SOURCE' ? { language: 'PYTHON' } : {}),
      }),
    });

    if (!response.ok) {
      const action = 'publish the notebook';
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }

    res.json({ success: true, path: destination_path });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  DBC Notebook Extraction (preview contents)
// ═══════════════════════════════════════════════════

app.get('/api/dbc/info', (req, res) => {
  try {
    if (!fs.existsSync(BUNDLED_NOTEBOOK_PATH)) {
      return res.status(404).json({ error: 'Bundled notebook file not found.' });
    }
    res.json(notebookInfo(BUNDLED_NOTEBOOK_PATH, BUNDLED_NOTEBOOK_FILE));
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Demo data — "I don't have data" flow
// ═══════════════════════════════════════════════════

app.get('/api/demo-data/templates', (_req, res) => {
  res.json({
    templates: Object.entries(TEMPLATE_META).map(([id, meta]) => ({
      id,
      label: meta.label,
      tables: meta.tables,
    })),
  });
});

// REQ-C65-RUNLAUNCH: a launch answers inside the Apps proxy limit. launchDiscover runs on (launchBoard); the request waits LAUNCH_ANSWER_MS for it
// and otherwise answers 202 with a launch id, which GET /api/run/launch/:launchId resolves to the same status and body the request would have had.
// The same person and key (session id) join the launch already running, so a second press never starts a second run.
const { board: launchBoard, launcherKey } = LB;

// C67-START-SYNC-ROUTES: every other start route that waits on the workspace answers the same way, on this one board (LB.answered).

/**
 * Two-step Databricks pipeline: generate demo UC tables → run Inspire discovery.
 * Body: { description, business_name, inspire_database?, cluster_id?, session_id?, plant_kind_signals? }
 */
const NO_DEMO_CHAT_MODEL = 'Sample data needs a chat model, and none is served to this App. Serve a Databricks-hosted chat model, a provisioned throughput endpoint or a Unity Gateway route, grant the App access to it, or send chat_model with the name of one you can use.';
// The first chat model the signed-in person's workspace serves, ranked as the other chat routes rank it; null when the list was read and names none, '' when it was not readable.
async function demoChatModelName(req) {
  try {
    const call = (method, apiPath, body) => jsonOf(dbFetch, req.dbHost, req.dbToken, apiPath, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const { names, listed, reason } = await appChatModels(call, {}, {});
    if (names && names[0]) return { name: names[0] };
    return listed && listed.ok ? { name: null, reason: reason || '' } : { name: '' };
  } catch (err) {
    return { name: '' };
  }
}
app.post('/api/demo-data/start', requireToken, LB.answered('demo-data', async (req, res) => {
  try {
    const {
      description = '',
      business_name = '',
      inspire_database: bodyInspireDb,
      cluster_id,
      session_id: bodySessionId,
      discovery_type: discoveryType = '',
      demo_schema: demoSchema = '',
      generation_path: askedGenerationPath = '',
      chat_model: askedChatModel = '',
    } = req.body || {};

    const businessName = String(business_name || '').trim();
    if (!businessName) {
      return res.status(400).json({ error: 'business_name is required' });
    }
    const desc = String(description || '').trim();
    if (!desc) {
      return res.status(400).json({ error: 'description is required: describe the data you want to simulate' });
    }

    const inspireDb = String(bodyInspireDb || DEFAULT_INSPIRE_DB || '').trim();
    if (!inspireDb || !inspireDb.includes('.')) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const [catalog] = inspireDb.split('.');

    const sessionId =
      String(bodySessionId || '').trim() ||
      `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

    console.log(`\n📦 Demo pipeline (Genie generator → go/inspire): tracking ${inspireDb}`);

    const writes = discoverWrites({ '11_generation_path': String(askedGenerationPath || '') }, cachedNotebookPath || DEFAULT_NOTEBOOK_PATH);
    const output = await outputWriteVerdict(req, writes);
    if (output.refused) return res.status(output.refused.status).json(writeRefusalBody(req.policyKey, output.refused));

    const asked = String(askedChatModel || '').trim();
    const found = asked ? { name: asked } : await demoChatModelName(req);
    const chatModel = found.name;
    if (chatModel === null) {
      const gatewayRefused = /refused/i.test(found.reason || '');
      return res.status(424).json({ error: gatewayRefused ? `${NO_DEMO_CHAT_MODEL} ${found.reason}` : NO_DEMO_CHAT_MODEL, code: 'no_chat_model' });
    }

    const pipelineClusterId =
      String(cluster_id || process.env.INSPIRE_CLUSTER_ID || process.env.INSPIRE_DEPLOY_CLUSTER_ID || '').trim() ||
      undefined;

    const pipelineWarehouseId =
      String(req.body?.warehouse_id || DEFAULT_WAREHOUSE_ID || '').trim() || undefined;

    const appSpApplicationId = resolveInspireAppServicePrincipalId();
    if (!appSpApplicationId) {
      console.warn(
        '⚠️ Demo pipeline: the go/inspire App identity not resolved, so step 1 may skip its grants',
      );
    }

    const pipelineRun = await triggerDemoDataPipeline(
      dbFetch,
      databricksJobRunUrl,
      req.dbHost,
      req.dbToken,
      {
        description: desc,
        businessName,
        inspireDatabase: inspireDb,
        sessionId,
        cluster_id: pipelineClusterId,
        warehouse_id: pipelineWarehouseId,
        app_sp_application_id: appSpApplicationId,
        plantKindSignals: req.body?.plant_kind_signals !== false,
        chatModel,
        discoveryType: String(discoveryType || ''),
        demoSchema: String(demoSchema || ''),
        generationPath: output.generationPath || String(askedGenerationPath || '').trim(),
        ensureInspireNotebookPublished: ensureNotebookPublished,
        resolveWorkspaceNotebookObjectPath,
        launchedBy: RP.forwardedPerson(req.headers),
        recordRun: async (run) => {
          const launchedBy = run.launchedBy || '';
          const openedSession = Boolean(launchedBy) && await sessionIsNew(req.dbHost, req.dbToken, run.inspireDatabase, run.sessionId);
          return recordLaunchOrStop(req.dbHost, req.dbToken, { runId: run.runId, jobId: run.jobId, runType: 'discovery', inspireDatabase: run.inspireDatabase, sessionId: run.sessionId,
            openedSession, launchedBy: launchedBy || LAUNCHER_UNKNOWN, outputFolder: output.folder || writes.folders[0] || '', outputChecked: output.checked || '', currency: run.currency }, req.dbToken);
        },
      },
    );

    res.json({
      ok: true,
      session_id: pipelineRun.session_id,
      pipeline: pipelineRun.pipeline,
      inspire_run_id: pipelineRun.run_id,
      inspire_job_id: pipelineRun.job_id,
      job_run_url: pipelineRun.job_run_url,
      viewer_granted: pipelineRun.viewer_granted,
      ...(pipelineRun.viewer_note ? { viewer_note: pipelineRun.viewer_note } : {}),
      ...(output.warnings && output.warnings.length ? { warnings: output.warnings } : {}),
      steps: [
        { key: 'generate_demo_data', label: 'Generate & store demo data', notebook: pipelineRun.pipeline.step1_notebook },
        {
          key: 'inspire_discovery',
          label: 'Run go/inspire discovery',
          notebook: pipelineRun.pipeline.inspire_agent_notebook,
        },
      ],
    });
  } catch (err) {
    const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    console.error('demo-data/start failed:', err.message);
    PM_ERROR.sendFailure(res, code, err.message, err.capabilities ? { capabilities: err.capabilities } : undefined);
  }
}));

// ═══════════════════════════════════════════════════
//  Submit notebook run
// ═══════════════════════════════════════════════════

// REQ-793 (C65-CLS5K): the answer of one run check, as the send of it to whichever request collects it (runChecks below), so the request answers within a fixed bound.
async function runCheckAnswer(req, params) {
  try {
    const { reads, access, model } = await checkLaunchReads(req, params, true);
    if (reads.refusal) {
      // RC7W-W1b-09: Review asks once: every table it named that the person cannot read, listable or not (the person already holds these names).
      const asked = new Set(String(params['01_uc_metadata'] || '').split(',').map((n) => n.trim().toLowerCase()));
      const all = (reads.refusal.lost || []).filter((n) => asked.has(String(n).toLowerCase()));
      const { refusal } = reads;
      return (res) => PM_ERROR.sendFailure(res, refusal.status, refusal.message, { ...refusalExtra(refusal), ...(all.length ? { unreadable_all: all } : {}) });
    }
    const body = { permissions: [...model, ...access.permissions], warnings: access.warnings, capabilities: await runCapabilities(req, params) };
    return Object.assign((res) => res.json(body), { clear: body.permissions.length === 0 });
  } catch (err) {
    const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    return (res) => PM_ERROR.sendFailure(res, code, err.message);
  }
}

const runChecks = RCJ.createCheckJobs({ reusable: (send) => send.clear === true }); // only an answer with nothing to grant is reused
const RUN_CHECK_PENDING = 'the tables you picked';
// One check per person and scope: the wizard's next ask joins the check in flight instead of starting another.
const runCheckKey = (req, params) => crypto.createHash('sha256').update(`${personTokenOf(req) || ''}\n${JSON.stringify(params)}`).digest('hex');

app.post('/api/run/check', requireToken, async (req, res) => {
  const params = (req.body && req.body.params && typeof req.body.params === 'object') ? { ...req.body.params } : {};
  if (!personTokenOf(req)) return PM_ERROR.sendFailure(res, 401, RP.NO_PERSON_TOKEN);
  const got = await runChecks.answer(runCheckKey(req, params), () => runCheckAnswer(req, params));
  // still checking: the wizard keeps Next and Start off and asks again (StartWizard useRunCheck); nothing is refused yet
  if (!got) return res.json({ permissions: [], warnings: [], pending: [RUN_CHECK_PENDING], check_pending: true, retry_after_ms: 3000 });
  return got.value ? got.value(res) : PM_ERROR.sendFailure(res, 500, String((got.error && got.error.message) || got.error));
});

app.post('/api/run', requireToken, async (req, res) => {
  const { cluster_id, notebook_path } = req.body;
  const params = (req.body.params && typeof req.body.params === 'object') ? { ...req.body.params } : {};
  const profileId = String(req.body.profile_id || '').trim();
  if (profileId && !BP.isProfileId(profileId)) return res.status(400).json({ error: 'profile_id must be a profile id go/inspire gave out' });
  // C69-DOUBLE-LAUNCH: the page makes a new session id on every press, so the key is what the press asked for (everything but the session id), never the id: a second press joins the first.
  const { '14_session_id': pressedSession, ...asked } = params;
  const key = `run:${crypto.createHash('sha256').update(JSON.stringify([asked, notebook_path || '', cluster_id || '', profileId])).digest('hex')}`;
  return launchAnswered(req, res, key, { params, notebook_path, cluster_id, profileId }, { joinDone: false, tag: String(pressedSession || '') });
});

async function launchAnswered(req, res, key, args, join = {}) {
  const owner = launcherKey(req);
  const entry = launchBoard.start(`${owner}|${key}`, owner, async () => {
    let status = 200;
    let sent = null;
    const out = { status(code) { status = code; return out; }, json(data) { sent = data; return out; } };
    await launchDiscover(req, out, args);
    // C69-DOUBLE-LAUNCH: a press that joins this launch learns the session id the run really uses (the first press's, not its own).
    if (status < 400 && sent && typeof sent === 'object') sent = { ...sent, session_id: String(args.params['14_session_id'] || '') };
    return { status, body: sent };
  }, join);
  const result = await launchBoard.within(entry, Math.min(LB.answerMs(), RCJ.answerMsOf())); // the same bound as the run check (REQ-793)
  // REQ-793 (C65-RUNLAUNCH-SYNC): the 202 also says `launch_pending` with the launch's id, so the wizard asks again with the same body (that ask joins this launch, so no second run starts).
  if (!result) return res.status(202).json({ ...LB.startingBody(entry), launch_pending: true, pending_id: entry.id, pending: ['your run'], retry_after_ms: 3000 });
  return res.status(result.status).json(result.body);
}

app.get('/api/run/launch/:launchId', requireToken, LB.follow);

// The job a recorded run belongs to, from Inspire's own launch record (App database). Null when it is not recorded.
async function runJobIdOf(req, runId) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statement = table && DEFAULT_WAREHOUSE_ID ? L.runJobStatement(table, runId) : null;
  if (!statement) return null;
  try {
    return L.jobIdOf(await launchSql(resolveHost(req), statement, req.dbToken));
  } catch (err) {
    console.warn(`run again: the job of run ${runId} could not be read from the launch record: ${err.message}`);
    return null;
  }
}

// Databricks refused the person's read of the run. A permission refusal names the job and the grant to ask for; the raw body never reaches the person.
async function refuseRunAgain(req, res, response) {
  const runId = req.params.runId;
  const action = `read run ${runId} to run it again`;
  const refusalBody = await response.text();
  logApiBody(action, response.status, refusalBody);
  if (response.status !== 403) return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
  const jobId = await runJobIdOf(req, runId);
  // REQ-418: Inspire reads the run as the App's service principal, so the grant is named for the App, never for the person.
  const app = SP_CLIENT_ID;
  const job = jobId ? `job ${jobId}` : 'the job of this run';
  const message = `go/inspire could not read run ${runId} to run it again: the App needs CAN VIEW (or CAN MANAGE RUN) on ${job} in Databricks. `
    + "Ask an App manager or the job's owner to grant it, then try again.";
  const steps = jobId
    ? [`In Databricks, open job ${jobId} > Permissions, and add the go/inspire App with Can view`,
      `databricks api patch /api/2.0/permissions/jobs/${jobId} --json '{"access_control_list":[{"service_principal_name":"${app}","permission_level":"CAN_VIEW"}]}'`]
    : [`In Databricks, find the job of run ${runId} and give the go/inspire App Can view on it`];
  const permission = permissionRequired({ steps, principal: app,
    why: `go/inspire reads run ${runId} as the App, and the App cannot view its job.` });
  return PM_ERROR.sendFailure(res, 403, message, { permissions: [permission] });
}

async function taskValuesOfRun(req, run) {
  const values = {};
  for (const taskKey of LC.referencedTasksOf(run)) {
    const taskRun = (run.tasks || []).find((t) => t && t.task_key === taskKey);
    if (!taskRun || !taskRun.run_id) continue;
    try {
      const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get-output?run_id=${encodeURIComponent(taskRun.run_id)}`);
      if (!response.ok) continue;
      const result = parseExactJson(String(((await response.json()).notebook_output || {}).result || ''));
      if (result && typeof result === 'object' && !Array.isArray(result)) values[taskKey] = result;
    } catch (_) { }
  }
  return values;
}

// REQ-418: the old run is read as the App's service principal, the same identity every launch uses, so the run is read and run again the same way for everyone.
app.post('/api/run/:runId/again', requireToken, async (req, res) => {
  const sessionId = String((req.body || {}).session_id || '').trim();
  if (!isInt64Id(sessionId)) return res.status(400).json({ error: 'session_id must be a numeric go/inspire session id' });
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${req.params.runId}`);
    if (!response.ok) return await refuseRunAgain(req, res, response);
    let run;
    try {
      run = parseExactJson(await response.text());
    } catch (parseErr) {
      console.error(`run again: the read of run ${req.params.runId} was not JSON: ${String(parseErr.message).slice(0, 300)}`);
      return PM_ERROR.sendFailure(res, 502, `go/inspire could not read run ${req.params.runId} to run it again: Databricks did not answer with a run. Try again, and tell an App manager if it repeats.`);
    }
    const again = LC.runAgainOf(run, req.params.runId, sessionId, await taskValuesOfRun(req, run));
    if (again.problem) return res.status(409).json({ error: `${again.problem}.` });
    again.params = await readSpilledParams(again.params, (sql, parameters) => executeSql(req.dbHost, req.dbToken, DEFAULT_WAREHOUSE_ID, sql, parameters));
    const names = profileTableNames();
    const link = names && BP.linksOfSessionsStatement(names.links, names.profiles, again.params['02_inspire_database'], [LC.sourceSessionOf(run)]);
    if (link) {
      try {
        const [row] = await launchSql(req.dbHost, link, req.dbToken);
        if (row && BP.isProfileId(row.profile_id)) again.profileId = String(row.profile_id);
      } catch (err) {
        if (!isMissingTableError(err)) console.warn(`run again: the business profile of run ${req.params.runId} could not be read: ${err.message}`);
      }
    }
    return launchAnswered(req, res, `again:${req.params.runId}`, again, { joinDone: false, tag: sessionId }); // C69-DOUBLE-LAUNCH: not keyed by the session id the page makes per press
  } catch (err) {
    const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    return PM_ERROR.sendFailure(res, code, err.message);
  }
});

// The read and access checks a launch or a check runs before any job exists. Both are bounded (raceLaunchCheck), so a
// schema pick whose tables the warehouse never lists ends with a reason, not a request held open forever.
// REQ-405: the identity a run uses (the App's service principal, REQ-418) must be able to query a chat model.
// The check is lib/modelAccess.js; the App does not wait for the agent to fail with no_model.
const MODEL_ACCESS_BLOCK = 'go/inspire cannot start a run yet: the identity the run uses cannot query a chat model. '
  + 'Ask a workspace admin for the permission in Permission Required, then run again.';

// REQ-424: what the App's own model check last found, served on MODEL_CHECK_ROUTE for the installer and for anyone who asks. It is
// pending until the first check, and every check (startup, each launch check) replaces it.
let modelAccessRecord = { state: 'pending' };

const modelCall = (host, token, attempts) => (method, path, body) => jsonOf(dbFetch, host, token, path,
  body === undefined ? { method, attempts } : { method, attempts, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// REQ-803: the run check (not a launch, which re-checks) reuses a confirmed answer under this age (no serving call), and a 429 in the probe of a run check or a launch is reported at once, never waited out (a launch answers inside LAUNCH_ANSWER_MS).
const MODEL_RECORD_FRESH_MS = 10 * 60 * 1000;

async function checkModelAccess(host, token, principal, attempts) {
  const { plan, why } = await modelCheck({ call: modelCall(host, token, attempts), principal });
  modelAccessRecord = plan ? selfCheckRecord(plan, principal) : { state: 'unchecked', reason: `The model check could not run: ${why}` };
  return plan && plan.permission ? [plan.permission] : [];
}

async function discoverModelAccess(req, reuse = false) {
  const token = await appOwnToken();
  const principal = SP_CLIENT_ID;
  if (!token || !principal) return [];
  const rec = modelAccessRecord;
  if (reuse && rec.state === 'checked' && !rec.blocked && rec.callable && rec.principal === principal && Date.now() - Date.parse(rec.checkedAt) < MODEL_RECORD_FRESH_MS) return [];
  try {
    return await checkModelAccess(req.dbHost, token, principal, 1);
  } catch (err) {
    console.warn(`model access check: ${err.message || err}`);
    return [];
  }
}

// D-UGW-4A: on startup the App checks, with its own service principal token, that it can call a chat model, and records the result.
async function selfCheckModelAccess() {
  const host = resolveHost({ headers: {} });
  // REQ-418 (D-SL-10B): every run uses the App's service principal, so the App is always the identity checked.
  const token = await appOwnToken();
  if (!host || !token || !SP_CLIENT_ID) {
    modelAccessRecord = { state: 'unchecked', reason: 'The go/inspire App has no token to call a model with.' };
    return;
  }
  try {
    await checkModelAccess(host, token, SP_CLIENT_ID);
  } catch (err) {
    console.warn(`model access self-check: ${err.message || err}`);
    modelAccessRecord = { state: 'error', reason: `The check failed: ${String(err.message || err).slice(0, 160)}` };
  }
}

// REQ-420: a run never starts on a catalog the App can no longer read (the installer was run again without it, or its grant was removed).
async function droppedCatalogRefusal(req, params) {
  const { catalogs, schemas, tables } = ucMetadataParts(params['01_uc_metadata']);
  const named = [...catalogs, ...[...schemas, ...tables].map((n) => n.split('.')[0])];
  if (!named.length) return null;
  const granted = await appCatalogGrants(req, null, 0, named);
  const dropped = granted ? droppedCatalogs(named, granted) : [];
  if (!dropped.length) return null;
  return { status: 403, message: `go/inspire can no longer read ${dropped.length === 1 ? 'the catalog' : 'the catalogs'} ${dropped.join(', ')}, so the run did not start. `
    + `Take ${dropped.length === 1 ? 'it' : 'them'} off your selection, or ask whoever installed go/inspire to run the installer again with ${dropped.length === 1 ? 'it' : 'them'}.`,
  unreadable: dropped };
}

// SEC-01 (W5), SEC-02 (F7): the launcher's own read is checked again right before a job starts, and a session is opened by a colleague only
// when the same check passes. The probe is a LIMIT 0 read with the person's sign-in, on every table of the scope. Nothing is granted: the
// refusal names a table-level SELECT. The check fails closed: a scope that cannot be probed in full (no warehouse, no App token to list it,
// more tables than SCOPE_PROBE_CEILING, a listing or a probe that fails for any reason) is a refusal, and only a successful probe counts as readable.
const SCOPE_PROBE_CEILING = 5000;
// C65-CLS5K (REQ-793): live, a 500-table LIMIT 0 statement took 3.4 s and a 50-table one 1.1-2.8 s, so 5,000 tables are 10 statements per reader, not 100
// that queue on a warehouse the wizard's listings and Classify also use. A refused chunk is bisected down to its tables as before.
const SCOPE_PROBE_CHUNK = 500;
const SCOPE_PROBE_SINGLES = 64; // a refused chunk this small is probed table by table in one wave, not halved level by level (each level is a warehouse round)
const SCOPE_PROBE_PARALLEL = 12; // a 5,000-table scope is 10 statements: one wave per reader
const UNCHECKED_SCOPE = { status: 403, request: 'person', permissions: [], unreadable: [] };
// SEC-02 (c23): the check fails closed for a launch as well as for a session. A launch with no sign-in token of the person, a scope that cannot be
// listed or probed in full, or a probe that fails for any reason other than a plain denial is a refusal with a clear reason. Outside a Databricks
// App (local development, no proxy) there is no person token to probe with, so the check is skipped there only.
const UNCHECKED_MESSAGE = 'go/inspire could not check that you can read every table of this scope, so it is not shown. Try again, or ask the person who launched it.';
const NO_SIGN_IN_MESSAGE = 'go/inspire cannot check what you can read because your sign-in did not reach it. Sign in to the workspace and open go/inspire through its Apps URL, so it can check your read access.';
const SCOPE_CAP_MESSAGE = `go/inspire could not check that you can read every table of this scope, so the run did not start. This pick holds more than ${SCOPE_PROBE_CEILING.toLocaleString('en-US')} tables: take some tables off your selection, or pick schemas instead of the whole catalog.`;
const LAUNCH_UNCHECKED_MESSAGE = 'go/inspire could not check that you can read every table of this scope, so the run did not start. Try again, or take some tables off your selection.';

// SEC-03 (c23): the App lists a scope with its own token, so a table name from that list is shown to a person only when the person's own token can
// get that table (list it). The rest is a count. A name the person's token cannot get is never in a message, a GRANT or an `unreadable` list.
const NAME_CHECK_CEILING = 50;
async function listableNames(req, names, owners = new Map()) {
  const person = forwardedTokenOf(req);
  if (!person || !names.length) return [];
  const checked = names.slice(0, NAME_CHECK_CEILING);
  const seen = await Promise.all(checked.map(async (name) => {
    try {
      const resp = await dbFetch(req.dbHost, person, `/api/2.1/unity-catalog/tables/${encodeURIComponent(name)}`);
      if (resp.ok) owners.set(name, ((await resp.json().catch(() => null)) || {}).owner || '');
      return resp.ok;
    } catch {
      return false;
    }
  }));
  return checked.filter((_n, i) => seen[i]);
}

function countText(n) {
  return `${n} table${n === 1 ? '' : 's'}`;
}

// The refusal for tables the person cannot read: names the ones the person can list, counts the others. `lead(subject, list)` words the sentence.
async function lostTablesRefusal(req, lost, { why, message }) {
  const email = RP.forwardedPerson(req.headers);
  const all = [...lost].sort();
  const owners = new Map();
  const shown = await listableNames(req, all, owners);
  const hiddenCount = all.length - shown.length;
  const permission = shown.length ? permissionRequired({ statements: readStatementsFor(shown, email || 'you'), principal: email || 'you', why: why(shown) }) : null;
  return { status: 403, request: 'person', permissions: permission ? [permission] : [], message: message(shown, hiddenCount, owners), unreadable: shown, lost: all,
    ...(hiddenCount ? { unreadable_hidden: hiddenCount } : {}) };
}

// SEC-02 (c23 sec_wire): every table of the scope is read with the person's token, but in chunks of SCOPE_PROBE_CHUNK per statement (one LIMIT 0
// branch per table, so the whole chunk is analysed and checked, and none reads a row). A chunk that fails with a denial or a missing table is
// bisected until the tables that fail are named; a failure that is not a denial (warehouse, timeout) is "not checked" and fails closed.
function scopeProbeStatement(tables) {
  // A single table keeps the plain per-table probe; several are joined with UNION ALL (each branch parenthesised for its own LIMIT).
  if (tables.length === 1) return { sql: `SELECT 1 FROM ${quoteTable(tables[0])} LIMIT 0`, parameters: null };
  return { sql: tables.map((t) => `(SELECT 1 FROM ${quoteTable(t)} LIMIT 0)`).join(' UNION ALL '), parameters: null };
}

async function probeScopeTables(req, person, warehouseId, tables) {
  const lost = [];
  let notChecked = false;
  async function probe(chunk) {
    if (notChecked) return;
    try {
      const statement = scopeProbeStatement(chunk);
      await executeSql(req.dbHost, person, warehouseId, statement.sql, statement.parameters);
    } catch (err) {
      const reasons = chunk.map((table) => tableAccessReason(table, err && err.message));
      if (!reasons.some((why) => why === 'no read access' || why === 'not found')) {
        notChecked = true;
      } else if (chunk.length === 1) {
        lost.push(chunk[0]);
      } else if (chunk.length <= SCOPE_PROBE_SINGLES) {
        await Promise.all(chunk.map((table) => probe([table])));
      } else {
        const half = Math.ceil(chunk.length / 2);
        await Promise.all([probe(chunk.slice(0, half)), probe(chunk.slice(half))]);
      }
    }
  }
  const chunks = [];
  for (let i = 0; i < tables.length; i += SCOPE_PROBE_CHUNK) chunks.push(tables.slice(i, i + SCOPE_PROBE_CHUNK));
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(SCOPE_PROBE_PARALLEL, chunks.length) }, async () => {
    while (next < chunks.length && !notChecked) await probe(chunks[next++]);
  }));
  return { lost, notChecked };
}

// A scope is listed once per check: the listing promise is kept on the per-check req, keyed by the scope's entries.
function listedScope(req, entries) {
  const kept = req.scopeListings || (req.scopeListings = new Map());
  const key = entries.join('\n');
  if (!kept.has(key)) kept.set(key, scopeTables(dbFetch, req.dbHost, forwardedTokenOf(req), entries, SCOPE_PROBE_CEILING, listingsOf(req)));
  return kept.get(key);
}

// The tables of a scope to probe (listed with the person's token), or notChecked when the listing cannot be made in full.
async function scopeToProbe(req, scope, warehouseId) {
  const { catalogs, schemas, tables: picked } = ucMetadataParts(scope);
  const entries = [...picked, ...schemas, ...catalogs];
  if (!entries.length || !forwardedTokenOf(req)) return { entries, tables: [], notChecked: false };
  if (!warehouseId) return { entries, tables: [], notChecked: true };
  try {
    const { tables, more } = await listedScope(req, entries);
    return { entries, tables, notChecked: more, more }; // an empty listing is nothing to read, not a probe that failed
  } catch {
    return { entries, tables: [], notChecked: true };
  }
}

// The refusal for a scope whose tables `lost` the person cannot read (null when none and the check finished).
async function scopeRefusal(req, { lost, notChecked }, launch) {
  if (!lost.length && !notChecked) return null;
  if (!lost.length) return { ...UNCHECKED_SCOPE, message: launch ? LAUNCH_UNCHECKED_MESSAGE : UNCHECKED_MESSAGE };
  return lostTablesRefusal(req, lost, {
    why: (names) => `Discover starts only while you can read ${tablesText(names)}, and you can no longer read ${names.length === 1 ? 'it' : 'them'}.`,
    message: (names, hidden, owners) => (names.length
      ? `You cannot read ${countText(names.length + hidden)} of this scope, so the run did not start. Request Access to each first, or choose other tables you can read:\n`
        + `${names.map((n) => `- ${n}${owners.get(n) ? ` (owner: ${owners.get(n)})` : ''}`).join('\n')}${hidden ? `\n- and ${countText(hidden)} more you cannot see` : ''}`
      : `You cannot read ${countText(hidden)} of this scope, so the run did not start. Request Access to them first, or choose other tables you can read.`) });
}

// REQ-826 / REQ-1454: a launch whose read plan finds only unreadable tables is refused in the words of scopeRefusal (Request Access, or choose other tables),
// the same as a scope the probe finds lost, on every launch path (POST /api/run, /api/run/check, /api/inspire/plan/start).
async function launchTablesRefusal(req, reads) {
  const refusal = reads.refusal;
  if (!refusal || refusal.kind !== 'tables') return reads;
  const scoped = await scopeRefusal(req, { lost: refusal.unreadable, notChecked: false }, true); // only its words: the read plan's unreadable and permissions stay (REQ-406)
  return { ...reads, refusal: { ...refusal, message: scoped.message } };
}

async function launcherReadRefusal(req, scope, { emptyScopeRefuses = false, launch = false } = {}) {
  const person = forwardedTokenOf(req);
  const warehouseId = person ? (await requestedInspireDb(req)).warehouseId : '';
  const probe = await scopeToProbe(req, scope, warehouseId);
  const unchecked = { ...UNCHECKED_SCOPE, message: launch ? LAUNCH_UNCHECKED_MESSAGE : UNCHECKED_MESSAGE };
  if (!person) return policyEnforced() && probe.entries.length ? { ...unchecked, message: NO_SIGN_IN_MESSAGE } : null;
  if (!probe.entries.length) return emptyScopeRefuses ? unchecked : null;
  if (probe.more) return { ...UNCHECKED_SCOPE, message: SCOPE_CAP_MESSAGE }; // known from the listing: no probe SQL
  const probed = probe.tables.length ? await probeScopeTables(req, person, warehouseId, probe.tables) : { lost: [], notChecked: false };
  const refusal = await scopeRefusal(req, { lost: probed.lost, notChecked: probe.notChecked || probed.notChecked }, launch);
  return refusal;
}

// RC11-ACC-01: Discover reads as the App, so a launch also reads every table of the scope with the App's own token (the same probe as the person's).
// A table the App cannot read is a refusal for Inspire with its grants; no App token, or a probe that is not a plain denial, fails closed.
// It runs after discoverAppAccess, which already names the App's own grants (SEC-01 AT3); this is the backstop for what that check did not catch.
async function appScopeRefusal(req, scope) {
  const warehouseId = (await requestedInspireDb(req)).warehouseId;
  const { tables } = await scopeToProbe(req, scope, warehouseId);
  if (!tables.length) return null;
  const token = await appOwnToken().catch(() => '');
  // REQ-803 R3: the tables Discover's own probe (discoverAppAccess) just read with this token are not probed again. C65-CLS5K: it waits for that
  // probe only (req.appProbesSettled), not for the policy reads of the rest, which run side by side with this probe.
  if (req.appProbesSettled) await req.appProbesSettled;
  const proven = token ? provenReadable(req, token, warehouseId) : null;
  const unproven = token ? tables.filter((t) => !proven.has(t)) : tables;
  const probed = !token ? { lost: [], notChecked: true } : unproven.length ? await probeScopeTables(req, token, warehouseId, unproven) : { lost: [], notChecked: false };
  if (probed.notChecked) return { ...UNCHECKED_SCOPE, request: 'inspire', message: 'go/inspire could not check that it can read every table you picked, so the run did not start. Try again in a moment.' };
  if (!probed.lost.length) return null;
  const permission = permissionRequired({ statements: readStatementsFor(probed.lost, SP_CLIENT_ID), principal: SP_CLIENT_ID,
    why: `Discover reads ${tablesText(probed.lost)} as the go/inspire App, which cannot read ${probed.lost.length === 1 ? 'it' : 'them'} yet.` });
  return { status: 403, request: 'inspire', permissions: permission ? [permission] : [], unreadable: probed.lost,
    message: `go/inspire cannot read ${probed.lost.length} of the tables you picked, so the run did not start. Request access for go/inspire, then start again.` };
}

// RC11KF-K15-01: the scopes of a whole list are checked with ONE probe pass over the union of their tables (not one pass per scope). Each scope is
// refused for the tables of its own that the person cannot read, and any scope that cannot be checked in full is refused (fail closed).
async function scopeRefusals(req, texts) {
  const { warehouseId } = await requestedInspireDb(req);
  const probes = await Promise.all(texts.map((text) => scopeToProbe(req, text, warehouseId)));
  const union = [...new Set(probes.flatMap((p) => p.tables))];
  const probed = union.length ? await probeScopeTables(req, forwardedTokenOf(req), warehouseId, union) : { lost: [], notChecked: false };
  const lost = new Set(probed.lost);
  return Promise.all(probes.map((p) => (p.entries.length ? scopeRefusal(req, { lost: p.tables.filter((t) => lost.has(t)), notChecked: p.notChecked || probed.notChecked }, false) : { ...UNCHECKED_SCOPE, message: UNCHECKED_MESSAGE })));
}

// SEC-01 (W7): a session is shown only to its launcher (launchLedger launched_by) or to a person who can read every table in its scope with their
// own token. `scope` is { catalogs, schemas_str, tables_str } as __inspire_session stores it. Returns null when the person may see it, else the
// refusal of launcherReadRefusal (request 'person', a table-level SELECT). With no signed-in person there is nothing to check.
function sessionScopeText(scope) {
  return [scope && scope.catalogs, scope && scope.schemas_str, scope && scope.tables_str].map((v) => String(v || '').trim()).filter(Boolean).join(',');
}

// SEC-08 (c23): `tables` are the tables a hosted page really reads; when there are any they are checked in place of the session scope.
function scopeTextOf(scope, tables) {
  const named = (Array.isArray(tables) ? tables : []).map((t) => String(t || '').trim()).filter(Boolean);
  return named.length ? named.join(',') : sessionScopeText(scope);
}

function tableInScope(table, scope) {
  const norm = (v) => String(v || '').replace(/`/g, '').trim().toLowerCase();
  const { catalogs, schemas, tables } = ucMetadataParts(sessionScopeText(scope));
  const [catalog, schema] = norm(table).split('.');
  return tables.some((t) => norm(t) === norm(table)) || schemas.some((x) => norm(x) === `${catalog}.${schema}`) || catalogs.some((x) => norm(x) === catalog);
}

// A verdict that let a person in is kept SESSION_ALLOW_MS: every implement request runs this check, and each run re-read the launch record, the
// scope listing and a probe of every scope table on the warehouse (a busy warehouse made the Build wizard's reads time out). A refusal is never kept.
const SESSION_ALLOW_MS = 30000;
const sessionAllowed = new Map();
const sessionScopes = new Map();
async function sessionHiddenFrom(req, sessionId, scope, opts = {}) {
  const person = RP.forwardedPerson(req.headers);
  const key = person ? `${String(person).trim().toLowerCase()}|${sessionId}|${opts.noSession ? 'no-session-table|' : ''}${opts.unprobed ? 'unprobed|' : ''}${opts.withinScope ? 'in-scope|' : ''}${scopeTextOf(scope, opts.tables)}` : '';
  if (key && sessionAllowed.get(key) > Date.now()) return null;
  const hidden = await sessionHiddenUncached(req, sessionId, scope, opts);
  if (key && !hidden) {
    if (sessionAllowed.size > 2000) sessionAllowed.clear();
    sessionAllowed.set(key, Date.now() + SESSION_ALLOW_MS);
  }
  return hidden;
}

async function sessionHiddenUncached(req, sessionId, scope, { tables, launcher: known, checked, noSession, unprobed, withinScope } = {}) {
  const person = RP.forwardedPerson(req.headers);
  // Fail closed: with no person nothing is shown; with no sign-in token only the person's own launches are (their reads cannot be probed).
  if (!person) return { status: 403, request: 'person', permissions: [], unreadable: [] };
  if (known === undefined) isManager(req).catch(() => {});
  const launcher = known !== undefined ? known : await readLaunchRecord(req, { kind: 'session', inspireDatabase: (await requestedInspireDb(req)).inspireDatabase, sessionId: String(sessionId) }).catch((err) => { throw launchRecordUnreadable(`session ${sessionId}`, err); });
  if (launcher && launcher === String(person).trim().toLowerCase()) return null;
  if (noSession && !launcher) return null; // REQ-1410: no __inspire_session table and no launch record: the session does not exist, so there is no scope to hide (200, empty)
  if (!unprobed && (!launcher || !scopeTextOf(scope, tables)) && await isManager(req)) return null; // REQ-1419: a scope only the person's read called missing was never read by the App: no manager pass. UPG-01: a v1.6.0 run with no ledger row or no scope stays visible to a manager
  // REQ-1533: a table the person picked stands in for the run scope only when it is in that scope (the table, its schema or its catalog); any other table is no way into this session.
  if (withinScope && !(Array.isArray(tables) ? tables : []).every((t) => tableInScope(t, scope))) return { status: 403, request: 'person', permissions: [], unreadable: [] };
  if (!forwardedTokenOf(req)) { // no sign-in token to probe reads with: only the launcher sees it
    // SEC-03 (c23): with no sign-in token the person's own listing cannot be asked, so no table name is shown.
    return { status: 403, request: 'person', permissions: [], unreadable: [] };
  }
  const text = scopeTextOf(scope, tables); // RC11-A-01: runs sharing one scope share one check (a list passes `checked`)
  if (!checked) return launcherReadRefusal(req, text, { emptyScopeRefuses: true });
  if (!checked.has(text)) checked.set(text, launcherReadRefusal(req, text, { emptyScopeRefuses: true }));
  return checked.get(text);
}

// RC5-G-01: the launchers of the listed sessions in one ledger read (null when it cannot be read: each session then asks for itself).
async function launchersOf(req, ids) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statement = table && DEFAULT_WAREHOUSE_ID ? L.sessionLaunchersStatement(table, (await requestedInspireDb(req)).inspireDatabase, ids) : null;
  if (!statement) return null;
  try {
    const out = new Map();
    for (const r of await launchSql(resolveHost(req), statement, await policyReadToken(req))) if (!out.has(String(r.session_id))) out.set(String(r.session_id), String(r.launched_by || '').trim().toLowerCase() || null);
    req.knownLaunchers = new Map([...(req.knownLaunchers || []), ...ids.map((id) => [id, out.get(id) || ''])]); // the per-run verdicts of the same list reuse these
    return out;
  } catch { return null; }
}

// C47-CUJ-B-BUG-17: the currency each listed run was launched with, from the launch record. A run with none recorded (an older run) gets no field.
async function attachRunCurrencies(req, inspireDatabase, sessions) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  const statement = table && DEFAULT_WAREHOUSE_ID ? L.sessionCurrenciesStatement(table, inspireDatabase, sessions.map((s) => String(s.session_id))) : null;
  if (!statement) return;
  try {
    const seen = new Map();
    for (const r of await launchSql(resolveHost(req), statement, await policyReadToken(req))) if (r.currency && !seen.has(String(r.session_id))) seen.set(String(r.session_id), r.currency);
    for (const s of sessions) if (seen.has(String(s.session_id))) s.run_currency = seen.get(String(s.session_id));
    await attachWidgetCurrencies(req, table, inspireDatabase, sessions.filter((s) => !seen.has(String(s.session_id))));
  } catch { /* an unreadable record leaves the run on the reader's fallback */ }
}

// C47-CUJ-B-BUG-21: a run launched before the ledger held a currency: the currency its Discover job was launched with. At most WIDGET_CURRENCY_LOOKUPS
// Jobs reads per request, each bounded; a miss or an error leaves the run without the field. A found code is kept per session (a run's launch never changes).
const WIDGET_CURRENCY_LOOKUPS = 5;
const WIDGET_CURRENCY_MS = 4000;
const widgetCurrencies = new Map();
async function attachWidgetCurrencies(req, table, inspireDatabase, sessions) {
  for (const s of sessions) if (widgetCurrencies.has(String(s.session_id))) s.run_currency = widgetCurrencies.get(String(s.session_id));
  const missing = sessions.filter((s) => !s.run_currency).map((s) => String(s.session_id));
  const statement = missing.length ? L.sessionRunsWithoutCurrencyStatement(table, inspireDatabase, missing) : null;
  if (!statement) return;
  try {
    const runs = new Map();
    for (const r of await launchSql(resolveHost(req), statement, await policyReadToken(req))) if (r.run_id && !runs.has(String(r.session_id))) runs.set(String(r.session_id), r.run_id);
    const token = (await appOwnToken()) || req.dbToken;
    await Promise.all([...runs].slice(0, WIDGET_CURRENCY_LOOKUPS).map(async ([sid, runId]) => {
      try {
        const resp = await dbFetch(resolveHost(req), token, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(runId)}`, { signal: AbortSignal.timeout(WIDGET_CURRENCY_MS) });
        const code = resp.ok ? L.runWidgetCurrency(parseExactJson(await resp.text())) : '';
        if (!code) return;
        widgetCurrencies.set(sid, code);
        for (const s of sessions) if (String(s.session_id) === sid) s.run_currency = code;
      } catch { /* a slow or refused Jobs read leaves the run on the reader's fallback */ }
    }));
  } catch { /* an unreadable record leaves the run on the reader's fallback */ }
}

async function visibleSessions(req, warehouseId, parsedDb, sessions) {
  const person = RP.forwardedPerson(req.headers);
  if (!person) return [];
  if (!sessions.length) return sessions;
  const ids = [...new Set(sessions.map((s) => String(s.session_id)).filter((id) => /^\d+$/.test(id)))];
  if (!ids.length) return [];
  isManager(req).catch(() => {});
  const carried = new Map(sessions.filter((s) => s[SCOPE]).map((s) => [String(s.session_id), s[SCOPE]]));
  const unread = ids.filter((id) => !carried.has(id));
  const [scopeRows, launchers] = await Promise.all([
    unread.length ? executeSql(req.dbHost, await appOwnToken(), warehouseId,
      `SELECT session_id, catalogs, schemas_str, tables_str FROM \`${parsedDb.catalog}\`.\`${parsedDb.schema}\`.\`__inspire_session\` WHERE session_id IN (${unread.join(', ')})`).then(sqlResultToObjects) : [],
    launchersOf(req, ids),
  ]);
  const scopes = new Map([...carried, ...scopeRows.map((r) => [String(r.session_id), r])]);
  const checked = new Map();
  // RC11KF-K15-01: the scopes of the runs the person did not launch are checked together before the per-run verdicts read them.
  if (launchers && forwardedTokenOf(req)) {
    const texts = [...new Set(sessions.filter((s) => launchers.get(String(s.session_id)) !== String(person).trim().toLowerCase()).map((s) => scopeTextOf(scopes.get(String(s.session_id)) || {})))];
    const refusals = await scopeRefusals(req, texts);
    texts.forEach((text, i) => checked.set(text, refusals[i]));
  }
  const verdicts = await Promise.all(sessions.map(async (s) => {
    const scope = scopes.get(String(s.session_id)) || {};
    try {
      return !(await sessionHiddenFrom(req, s.session_id, scope, { checked, ...(launchers ? { launcher: launchers.get(String(s.session_id)) || null } : {}) }));
    } catch {
      return false; // a check that cannot finish shows nothing
    }
  }));
  return sessions.filter((_s, i) => verdicts[i]);
}

// SEC-02 (F4, REQ-518): the one session check every route and every implement handler calls before it reads anything. The scope is read
// with the App token (tracking table). Any failure to read it (no App token, no warehouse, bad id, read error) fails closed: the scope is
// treated as empty, which hides the session from everyone except its launcher. Returns null (may see) or the refusal.
// SEC-07 (c23 sec_wire): a non-manager's database and warehouse are the App's own, pinned by the same pinTarget the implement routes use.
async function requestedInspireDb(req) {
  await implementApi.pinTarget(req);
  const asked = String((req.query && req.query.inspire_database) || (req.body && req.body.inspire_database) || '').trim();
  const warehouse = String((req.query && req.query.warehouse_id) || (req.body && req.body.warehouse_id) || DEFAULT_WAREHOUSE_ID || '').trim();
  return { inspireDatabase: asked || DEFAULT_INSPIRE_DB, warehouseId: warehouse };
}

async function sessionHidden(req, sessionId, { tables, withinScope } = {}) {
  const sid = String(sessionId == null ? '' : sessionId).trim();
  let scope = null;
  let noSession = false;
  let unprobed = false;
  const { inspireDatabase, warehouseId } = await requestedInspireDb(req);
  const parsed = splitInspireDatabase(inspireDatabase);
  const scopeKey = `${inspireDatabase}|${warehouseId}|${sid}`;
  const kept = sessionScopes.get(scopeKey);
  if (kept && kept.until > Date.now()) scope = kept.scope;
  else if (isInt64Id(sid) && parsed && warehouseId) {
    const statement = `SELECT session_id, catalogs, schemas_str, tables_str FROM \`${parsed.catalog}\`.\`${parsed.schema}\`.\`__inspire_session\` WHERE session_id = ${sid} LIMIT 1`;
    // C75-VALUETOTALS-403: the scope is read as the App, then as the person, as /api/inspire/session reads it. A read that fails with both throws
    // (503 busy / 500) and is never read as an empty scope: an empty scope refused a person who can open the session (403 on value/totals, no table named).
    let failure = null;
    for (const [token, isApp] of [[await appOwnToken(), true], [req.dbToken, false]]) {
      if (!token) continue;
      try {
        scope = sqlResultToObjects(await executeSql(req.dbHost, token, warehouseId, statement))[0] || null;
        failure = null;
        if (scope) { noSession = false; unprobed = false; }
        break;
      } catch (err) {
        if (isMissingTableError(err)) { failure = null; if (isApp) { noSession = true; continue; } unprobed = !noSession; break; } // REQ-1410: a fresh install has no __inspire_session before the first run writes it: no scope, not a failure. Only the App's own read may say the session has no table (fail closed): a person's "not found" can also mean they cannot see the schema, and an App read that failed otherwise (403, 500, timeout) is never "no session"
        failure = err;
      }
    }
    // C89-MISSINGTABLE-500: a fresh database has no __inspire_session yet, so the session has no scope to hide: the same empty scope as a run with no row.
    // Only a missing table reads that way; permission denied or a warehouse that is down still throws.
    if (failure && !isMissingTableError(failure)) throw failure;
    if (scope) {
      if (sessionScopes.size > 2000) sessionScopes.clear();
      sessionScopes.set(scopeKey, { scope, until: Date.now() + SESSION_ALLOW_MS });
    }
  }
  return sessionHiddenFrom(req, sid, scope || {}, { tables, noSession, unprobed, withinScope }); // a failed read throws (503 busy / 500): never "you did not launch it"
}

// Cross-session lists: keeps the sessions the person may see. Same inspire database and warehouse as the request.
async function visibleSessionsOf(req, sessions) {
  const { inspireDatabase, warehouseId } = await requestedInspireDb(req);
  const parsed = splitInspireDatabase(inspireDatabase);
  if (!parsed || !warehouseId) return [];
  try {
    return await visibleSessions(req, warehouseId, parsed, sessions);
  } catch {
    return [];
  }
}

// SEC-02 (F4): the newest sessions (the list the Start page shows) that this person may see. Cross-session reads start from this list.
// C46 slow2: the page load fires /sessions, /portfolio, /value/totals and /feedback together and each re-ran the session list and its checks.
// Concurrent identical calls share one promise and the answer is kept like VALUE_TOTALS_CACHE; a failed call is dropped, never kept.
const SHARED_LISTS = new Map();
function sharedList(req, kind, warehouse_id, table, cap, load) {
  const key = `${kind}|${String(RP.forwardedPerson(req.headers) || '').trim().toLowerCase()}|${warehouse_id}|${table}|${cap}`;
  const kept = SHARED_LISTS.get(key);
  if (kept && Date.now() - kept.at < valueTotalsTtlMs()) return kept.promise;
  const promise = load();
  SHARED_LISTS.set(key, { at: Date.now(), promise });
  promise.catch(() => SHARED_LISTS.delete(key));
  return promise;
}
// The raw session rows (callers change them, so each gets copies).
const sessionListOf = async (req, warehouse_id, table, cap, run = async (statement) => sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id, statement.sql, statement.parameters))) => {
  const got = await sharedList(req, 'rows', warehouse_id, table, cap, () => loadSessionList(run, table, cap));
  return { ...got, sessions: got.sessions.map((row) => ({ ...row })) };
};
function visibleSessionList(req, warehouse_id, parsedDb, cap = SESSION_LIST_CAP) {
  return sharedList(req, 'visible', warehouse_id, qualifiedInspireTable(parsedDb, '__inspire_session'), cap, () => visibleSessionListUncached(req, warehouse_id, parsedDb, cap));
}
async function visibleSessionListUncached(req, warehouse_id, parsedDb, cap) {
  const table = qualifiedInspireTable(parsedDb, '__inspire_session');
  try {
    const { sessions, truncated } = await sessionListOf(req, warehouse_id, table, cap);
    return { rows: await visibleSessionsOf(req, sessions), truncated };
  } catch (err) {
    const firstRun = firstRunList(err);
    if (firstRun) return firstRun;  // a fresh database has no runs yet: the normal first-run state
    throw err;
  }
}

const { SESSION_REFUSAL, sessionRefusalText } = PM_ERROR;
// SEC-02 (F4): answers 403 {request:'person'} and returns true when the session is hidden from this person. Every route that names a session
// calls it before it reads anything of that session.
async function refuseHiddenSession(req, res, sessionId) {
  const hidden = await sessionHidden(req, sessionId);
  if (!hidden) return false;
  PM_ERROR.sendFailure(res, 403, sessionRefusalText(hidden), { request: 'person', permissions: hidden.permissions || [], unreadable: hidden.unreadable || [] });
  return true;
}

// SEC-01 (W2): Inspire's principal must hold no write privilege on a source. Unity Catalog's effective permissions decide, so a grant made
// higher up or through a group counts. Inspire's own catalog and schema are not sources and are left out.
const WRITE_GUARD_LIMIT = 50;
async function writeGuardRefusal(req, scope, fresh = true) {
  const token = await appOwnToken();
  const principal = SP_CLIENT_ID;
  const { catalogs, schemas, tables: picked } = ucMetadataParts(scope);
  const entries = [...picked, ...schemas, ...catalogs];
  if (!token || !principal || !entries.length) return null;
  const { tables } = await scopeTables(dbFetch, req.dbHost, personTokenOf(req) || token, entries, undefined, listingsOf(req));
  const own = splitInspireDatabase(DEFAULT_INSPIRE_DB);
  const ownKey = own ? `${own.catalog}.${own.schema}`.toLowerCase() : '';
  const skip = (type, name) => {
    const n = name.toLowerCase();
    return Boolean(ownKey) && (type === 'catalog' ? n === own.catalog.toLowerCase() : n === ownKey || n.startsWith(`${ownKey}.`));
  };
  const held = await heldWrites(effectiveOnce(req), req.dbHost, token, principal, tables.slice(0, WRITE_GUARD_LIMIT), skip, fresh);
  if (!held.length) return null;
  const lines = held.map((h) => `${h.privilege.replace(/_/g, ' ')} on ${h.type} ${h.name}: ${h.fix}`);
  return { status: 409, unreadable: [],
    message: `The go/inspire App holds a write privilege on your source data, so the run did not start. go/inspire only reads customer data. Remove it, then start again. ${lines.join('; ')}.` };
}

function refusalExtra(refusal) {
  return { unreadable: refusal.unreadable, ...(refusal.request ? { request: refusal.request } : {}), ...(refusal.permissions ? { permissions: refusal.permissions } : {}) };
}

async function policiedRefusal(req, policied) {
  const shown = await listableNames(req, policied);
  const hidden = policied.length - shown.length;
  const which = shown.length ? `${shown.join(', ')}${hidden ? ` and ${countText(hidden)} more` : ''}` : countText(hidden);
  return { status: 403, request: 'person', permissions: [], unreadable: shown, ...(hidden ? { unreadable_hidden: hidden } : {}),
    message: `Discover reads as the App, and ${which} of this scope ${policied.length === 1 ? 'has' : 'have'} a row filter or a column mask that the App's read does not apply to you, `
      + 'so the run did not start. Take them off your selection.' };
}

// REQ-597: the run-scope probes (jobs, warehouse use, output schema), bounded; a probe that fails or times out answers nothing, never a refusal.
async function runCapabilities(req, params) {
  const [app, person] = [await appOwnToken(), personTokenOf(req)];
  const get = (token) => (path) => jsonOf(dbFetch, req.dbHost, token, path).catch(() => ({ ok: false, status: 0, data: {} }));
  return answeredWithin(runProbe({ get: get(app), getPerson: get(person), warehouseId: DEFAULT_WAREHOUSE_ID, database: params['02_inspire_database'] }).catch(() => []), 5000, []);
}

async function checkLaunchReads(launchReq, params, preview = false) { // REQ-803: only the run check (preview) may use the write guard's 60 s cache and a recent model answer; a launch reads fresh
  const person = personTokenOf(launchReq);
  if (!person) throw Object.assign(new Error(RP.NO_PERSON_TOKEN), { statusCode: 401 });
  // REQ-593: the launch only reads for the person; the job itself is still launched as the App by the caller.
    const req = Object.assign(Object.create(launchReq), { dbToken: person, dbTokenKind: PERSON_TOKEN, scopeListings: launchReq.scopeListings || (launchReq.scopeListings = new Map()), managerMemo: launchReq.managerMemo || (launchReq.managerMemo = new Map()) });
  return raceLaunchCheck((async () => {
    // REQ-803 R3: the catalog check and the read plan do not depend on each other, so they start together; a dropped catalog still wins.
    const droppedRead = droppedCatalogRefusal(req, params);
    const modelRead = discoverModelAccess(req, preview); // nor does the model check depend on the reads: it starts with them
    modelRead.catch(() => {});
    const readsRead = runReadPlan(dbFetch, req, discoverReads(params));
    readsRead.catch(() => {});
    isManager(req).catch(() => {}); // the App's ACL is read once for the whole check (managerMemo); asking now keeps it off the path to the first probe
    const dropped = await droppedRead;
    if (dropped) return { reads: { refusal: dropped, skipped: [], warnings: [] }, access: { permissions: [], warnings: [] }, model: [] };
    const reads = await launchTablesRefusal(req, await readsRead);
    const scope = reads.scope || params['01_uc_metadata'];
    const open = !reads.refusal;
    // RC7W-W1a-07: these checks do not depend on each other, so they run side by side; the first refusal in the old order still wins.
    const side = [
      open ? launcherReadRefusal(req, scope, { launch: true }).catch((err) => {
        console.warn(`launcher read check: ${err.message || err}`);
        return { ...UNCHECKED_SCOPE, message: LAUNCH_UNCHECKED_MESSAGE };
      }) : null,
      open ? writeGuardRefusal(req, scope, !preview).catch((err) => {
        console.warn(`write guard: ${err.message || err}`);
        return null;
      }) : null,
      modelRead,
    ];
    const nothing = { permissions: [], warnings: [] };
    const capped = await side[0]; // the cap is known from the listing: answer at once, the other checks need not finish
    if (capped && capped.message === SCOPE_CAP_MESSAGE) { side.slice(1).forEach((p) => p && p.catch(() => {})); return { reads: { ...reads, refusal: capped }, access: nothing, model: [] }; }
    const [lost, writes, model] = await Promise.all(side);
    if (lost) return { reads: { ...reads, refusal: lost }, access: nothing, model: [] };
    if (writes) return { reads: { ...reads, refusal: writes }, access: nothing, model: [] };
    // after the person's refusals: a refused launch makes no App read (T-593L7b-03). C65-CLS5K (REQ-793): the App's scope probe and its policy reads
    // start together (the probe waits only for discoverAppAccess's first-table probe), so 5,000 tables wait for the slower of the two, not their sum.
    if (open) req.appProbesSettled = new Promise((resolve) => { req.settleAppProbes = resolve; });
    const appLostRead = open ? appScopeRefusal(req, scope).catch((err) => {
      console.warn(`app read check: ${err.message || err}`);
      return { ...UNCHECKED_SCOPE, request: 'inspire', message: LAUNCH_UNCHECKED_MESSAGE };
    }) : null;
    const access = open ? await discoverAppAccess(req, scope) : nothing;
    const appLost = open ? await appLostRead : null;
    if (appLost) { // the grants discoverAppAccess named join the probe's, once each (SEC-01 AT3 reads them there)
      const key = (p) => (p.statements || []).join('\n');
      const own = new Set((appLost.permissions || []).map(key));
      appLost.permissions = [...(appLost.permissions || []), ...access.permissions.filter((p) => !own.has(key(p)))];
      return { reads: { ...reads, refusal: appLost }, access: nothing, model: [] };
    }
    // SEC-06 (c23): Discover reads as the App, which a person's row filter or column mask does not bind. Such a table stops the launch.
    if (access.policied && access.policied.length) {
      const refusal = await policiedRefusal(req, access.policied);
      return { reads: { ...reads, refusal }, access: nothing, model: [] };
    }
    return { reads, access, model };
  })(), preview ? previewCheckMs(process.env, RCJ.WORK_MS) : launchCheckMs());
}

const PROFILE_LINK_WAIT_MS = 1500;
// The value of `work` if it settles within `ms`, else `late` (the work goes on; `work` must handle its own failures).
function answeredWithin(work, ms, late) {
  let timer;
  const wait = new Promise((resolve) => { timer = setTimeout(() => resolve(late), ms); });
  return Promise.race([work, wait]).finally(() => clearTimeout(timer));
}

// REQ-0844: like answeredWithin, but `start(signal)` gets an AbortSignal that fires when the budget ends, so a statement nobody waits for is cancelled on the warehouse.
async function answeredOrCancelled(start, ms, late) {
  const stop = new AbortController();
  const NONE = Symbol('late');
  const got = await answeredWithin(start(stop.signal), ms, NONE);
  if (got !== NONE) return got;
  stop.abort();
  return late;
}

// c37 (REQ-582 REQ-583): before a Let Inspire Decides run is submitted, the App labels the scope (dev|prod, then the table role) with the cheapest
// gateway Claude model and writes <inspire_db>.__inspire_table_labels. It never blocks a launch (see appTableLabels.labelBeforeLaunch).
const labelProgress = createLabelProgress();
async function labelTablesBeforeLaunch(req, params) {
  const sessionId = String(params['14_session_id'] || '');
  return labelProgress.track(sessionId, RP.forwardedPerson(req.headers), (onProgress) => labelTablesNow(req, params, onProgress));
}
async function labelTablesNow(req, params, onProgress) {
  const token = (await appOwnToken()) || req.dbToken;
  const call = (method, apiPath, body) => jsonOf(dbFetch, req.dbHost, token, apiPath, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const tableOf = (cat, sch) => (t) => ({ fqn: String(t.full_name || `${cat}.${sch}.${t.name}`), comment: String(t.comment || ''),
    columns: (t.columns || []).map((c) => ({ name: c.name, type: c.type_text || c.type_name || 'string' })) });
  return TL.labelBeforeLaunch(params, {
    log: (line) => console.warn(line),
    modelNames: async () => (await gatewayModels(call)).names,
    callModel: async ({ model, prompt }) => {
      const got = await invokeChatModel(call, model, { messages: [{ role: 'user', content: prompt }], max_tokens: 8000 });
      if (!got.ok) throw new Error(`${model} answered HTTP ${got.status || 'error'}`);
      return replyContent(got.data);
    },
    run: async (sql, parameters) => executeSql(req.dbHost, token, DEFAULT_WAREHOUSE_ID, sql, parameters),
    listScope: async () => {
      const { path, catalogs, schemas, tables } = ucMetadataParts(params['01_uc_metadata']);
      if (path) return null;
      const named = { catalogs: [...catalogs], schemas: [] };
      const schemaNames = {};
      const tableNames = {};
      const catNames = new Set(catalogs);
      const addSchema = (cat, sch) => { (schemaNames[cat] = schemaNames[cat] || new Set()).add(sch); };
      for (const s of schemas) { const [c, sch] = s.split('.'); catNames.add(c); named.catalogs.push(c); named.schemas.push(s); addSchema(c, sch); }
      for (const t of tables) { const [c, sch] = t.split('.'); catNames.add(c); named.catalogs.push(c); named.schemas.push(`${c}.${sch}`); addSchema(c, sch); (tableNames[`${c}.${sch}`] = tableNames[`${c}.${sch}`] || []).push(t); }
      named.catalogs = [...new Set(named.catalogs)];
      named.schemas = [...new Set(named.schemas)];
      const wholeCat = new Set(catalogs);
      const catInfo = Object.fromEntries(((await listCatalogs(dbFetch, req.dbHost, token)).items || []).map((c) => [c.name, String(c.comment || '')]));
      return {
        userNamed: named,
        catalogs: [...catNames].map((name) => ({ name, comment: catInfo[name] || '' })),
        schemasOf: async (cat) => {
          if (!wholeCat.has(cat)) return [...(schemaNames[cat] || [])].map((name) => ({ name }));
          return (await listSchemas(dbFetch, req.dbHost, token, cat)).items.filter((s) => s.name && String(s.name).toLowerCase() !== 'information_schema')
            .map((s) => ({ name: s.name, comment: String(s.comment || '') }));
        },
        tablesOf: async (cat, sch) => {
          const picked = tableNames[`${cat}.${sch}`];
          if (picked && !wholeCat.has(cat) && !schemas.includes(`${cat}.${sch}`)) {
            const got = await Promise.all(picked.map((fqn) => call('GET', `/api/2.1/unity-catalog/tables/${encodeURIComponent(fqn)}`)));
            return got.filter((g) => g.ok).map((g) => tableOf(cat, sch)(g.data));
          }
          return (await listTables(dbFetch, req.dbHost, token, cat, sch)).items.map(tableOf(cat, sch));
        },
      };
    },
  }, { onProgress });
}

async function launchDiscover(req, res, { params, notebook_path, cluster_id, profileId = '' }) {
  try {
    const refused = LC.launchParamsProblem(params) || await launchSessionProblem(req, params);
    if (refused) return res.status(403).json(RP.refusalBody(req.policyKey, 'launcher', `${refused}.`));
    const { reads, access, model } = await checkLaunchReads(req, params);
    if (reads.refusal) return PM_ERROR.sendFailure(res, reads.refusal.status, reads.refusal.message, refusalExtra(reads.refusal));
    if (model.length) return PM_ERROR.sendFailure(res, 403, MODEL_ACCESS_BLOCK, { permissions: model });
    if (reads.scope) params['01_uc_metadata'] = reads.scope;
    // REQ-593d/593e: the job (the App's principal) profiles only the tables the person's own token can read.
    withReadableTables(params, (await scopeToProbe(req, params['01_uc_metadata'], (await requestedInspireDb(req)).warehouseId)).tables);
    // REQ-593a: the metadata the job loads is read here with the same person token, after the check above passed; the job never reads it as its own principal.
    withMetadataSnapshot(params, '');
    // REQ-025/REQ-097: the run grants the App CAN MANAGE on the folder it makes, so the strategy document always saves.
    withAppPrincipal(params, ownServicePrincipalId());
    // An empty listing is nothing to read (see scopeToProbe); the job itself refuses a launch that holds neither the list nor a snapshot.
    // C49-UPG-02: the snapshot is written once the pinned notebook folder and the run checks passed (beforeJob), so a refused launch writes nothing there.
    const snapshot = !params['20_readable_tables'] ? null : async () => {
      const snapshotPath = await snapshotForLaunch({ host: req.dbHost, warehouseId: (await requestedInspireDb(req)).warehouseId, personToken: personTokenOf(req), scope: params['01_uc_metadata'],
        folder: discoverWrites(params, notebook_path || cachedNotebookPath || DEFAULT_NOTEBOOK_PATH).folders[0], session: params['14_session_id'], plan: planIdOf(params), executeSql, dbFetch })
        .catch((err) => { console.warn(`metadata snapshot: ${err.message || err}`); return ''; });
      if (!snapshotPath) throw Object.assign(new Error(SNAPSHOT_FAILED_MESSAGE), { statusCode: 502 });
      withMetadataSnapshot(params, snapshotPath);
      console.log(`Reading the details of ${parseExactJson(params['20_readable_tables']).length} tables as you`);
    };
    await labelTablesBeforeLaunch(req, params).catch((err) => console.warn(`table labels: skipped (${err && err.message})`));
    const out = await triggerInspireNotebookJob(req.dbHost, req.dbToken, {
      params,
      notebook_path,
      cluster_id,
      jobType: 'discovery',
      launchedBy: RP.forwardedPerson(req.headers),
      writeCheck: (writes) => outputWriteVerdict(req, writes),
      runCheck: () => runCapabilities(req, params),
      beforeJob: snapshot,
      asker: req,
    });
    // The run exists, so the answer never waits long on the profile link: past PROFILE_LINK_WAIT_MS the run id goes back and the link finishes on its own.
    const profileWarning = profileId ? await answeredWithin(linkProfileToRun(req, { profileId, sessionId: params['14_session_id'], inspireDatabase: params['02_inspire_database'] }),
      PROFILE_LINK_WAIT_MS, 'go/inspire started the run and is still linking it to its business profile') : '';
    const warnings = [...reads.warnings, ...access.warnings, ...(out.warnings || []), ...(profileWarning ? [profileWarning] : [])];
    const details = [...(reads.skipped.length ? [skippedTablesDetail(reads.skipped)] : []), ...(out.warning_details || [])];
    res.json({ ...out, ...(warnings.length ? { warnings } : {}), ...(access.permissions.length ? { permissions: access.permissions } : {}), ...(details.length ? { warning_details: details } : {}), ...(reads.skipped.length ? { skipped_tables: reads.skipped } : {}) });
  } catch (err) {
    if (err.writeRefusal) return res.status(err.writeRefusal.status).json(writeRefusalBody(req.policyKey, err.writeRefusal));
    const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    PM_ERROR.sendFailure(res, code, err.message);
  }
}

const discoverAccess = createSourceAccess({ executeSql, sqlResultToObjects, dbFetch, appToken: appOwnToken });

async function discoverAppAccess(req, scope) {
  try {
    return await discoverAppAccessOf(req, scope);
  } finally {
    if (req.settleAppProbes) req.settleAppProbes(); // every way out lets appScopeRefusal go on
  }
}

async function discoverAppAccessOf(req, scope) {
  // REQ-593: the picked scope is listed with the signed-in person's own token; the reads that decide the grants are the App's (REQ-418).
  const token = personTokenOf(req);
  const { catalogs, schemas, tables: picked } = ucMetadataParts(scope);
  const entries = [...picked, ...schemas, ...catalogs];
  const none = { warnings: [], permissions: [] };
  if (!entries.length || !token || !DEFAULT_WAREHOUSE_ID) return none;
  try {
    // SEC-06 (c23 sec_wire): the launch read check now accepts a scope of up to SCOPE_PROBE_CEILING tables, so the row filter and column mask check
    // covers all of them too. The first APP_READ_PROBES tables also feed the App's grant offer; the rest are read in slices for their policies only.
    const { tables: every, more } = await listedScope(req, entries);
    const tables = every.slice(0, APP_READ_PROBES);
    if (!tables.length) return none;
    // REQ-418: the Discover job reads as the App, so the probes and the policy reads here are the App's own; the person's own read is launcherReadRefusal's.
    // The rest's policy reads do not depend on the first tables' probes: both start now.
    const restRead = discoverAccess.policiedOf(req, every.slice(APP_READ_PROBES));
    restRead.catch(() => {});
    const found = await discoverAccess.sourceAccess(req, DEFAULT_WAREHOUSE_ID, tables, 'discover', { wholeCatalogs: catalogs });
    if (req.settleAppProbes) req.settleAppProbes(); // C65-CLS5K: the App's scope probe may start (it skips the tables just proven)
    const policiedRest = await restRead;
    const warnings = [];
    const permissions = [];
    // SEC-01 (W1): the App's principal needs the grant, and its owner runs it. Discover never runs a grant with the launcher's sign-in: the
    // grant is named once as a Permission Required for the App.
    const read = appReadPermissions(found, SP_CLIENT_ID, { wholeCatalogs: catalogs });
    warnings.push(...read.warnings);
    permissions.push(...read.permissions);
    if (more) console.log(`Discover: checked the row filters and column masks of the first ${every.length} tables only`);
    return { warnings, permissions, policied: [...(found.policied || []), ...policiedRest] };
  } catch (err) {
    console.warn(`discover read check: ${err.message || err}`);
    return { permissions: [], warnings: [`go/inspire could not check that the App can read the tables you picked (${String(err.message || err).slice(0, 200)}), so Discover reads them as picked`] };
  }
}

// The token the App's write check runs with: the App's service principal, the identity that writes the output (REQ-418).
async function appWriteTokenOf() {
  return (await appOwnToken()) || '';
}

async function outputWriteVerdict(req, writes, { preview = false } = {}) {
  const plan = await outputPlan(dbFetch, req, writes, { appToken: await appWriteTokenOf(), appId: SP_CLIENT_ID, preview });
  return { ...plan, checked: 'passed' };
}

app.post('/api/output-folder/check', requireToken, async (req, res) => {
  const writes = discoverWrites({ '11_generation_path': String((req.body || {}).generation_path || '') }, cachedNotebookPath || DEFAULT_NOTEBOOK_PATH);
  const verdict = await outputWriteVerdict(req, writes, { preview: true });
  if (verdict.refused) return res.status(verdict.refused.status).json(writeRefusalBody(req.policyKey, verdict.refused));
  res.json({ allowed: true, folder: verdict.folder || writes.folders[0], checked: verdict.checked, warnings: verdict.warnings,
    ...(verdict.details.length ? { warning_details: verdict.details } : {}),
    ...(verdict.generationPath ? { generation_path: verdict.generationPath } : {}) });
});

// ═══════════════════════════════════════════════════
//  Run status & output
// ═══════════════════════════════════════════════════

app.param('runId', (req, res, next, runId) => (isInt64Id(runId) ? next() : next('route')));

async function taskErrorOf(req, taskRunId) {
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get-output?run_id=${encodeURIComponent(taskRunId)}`);
    if (!response.ok) return '';
    const data = await response.json();
    return String(data.error || '').replace(/^[A-Za-z_.]*(Error|Exception):\s*/, '').trim().slice(0, 1200);
  } catch (_) {
    return '';
  }
}

// A launch record that holds the proxy user id (a UUID) names the person only when the reader is that person; a raw id is never shown.
const startedByOf = (launch, req) => {
  const who = String((launch && launch.launched_by) || '').trim().toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(who)) {
    const mine = RP.forwardedPerson((req && req.headers) || {});
    return mine && String((req.headers || {})['x-forwarded-user'] || '').toLowerCase().includes(who) ? mine : '';
  }
  return who && who !== String(LAUNCHER_UNKNOWN).toLowerCase() ? who : '';
};

app.get('/api/run/:runId', requireToken, async (req, res) => {
  try {
    // SEC-02 (F6 class, REQ-518): the run state and its tasks' error text belong to the run's session, so the same check as the output runs first.
    if (await refuseHiddenRun(req, res, req.params.runId)) return;
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${req.params.runId}`);
    if (!response.ok) {
      const action = `read run ${req.params.runId}`;
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }
    const data = parseExactJson(await response.text());
    const state = data.state || {};
    const tasks = await Promise.all((data.tasks || []).map(async (t) => ({
      task_key: t.task_key,
      life_cycle_state: t.state?.life_cycle_state || 'UNKNOWN',
      result_state: t.state?.result_state || null,
      state_message: t.state?.state_message || '',
      notebook_path: t.notebook_task?.notebook_path || null,
      run_id: t.run_id || null,
      ...(t.state?.result_state === 'FAILED' && t.run_id ? { error: await taskErrorOf(req, t.run_id) } : {}),
    })));
    if (state.result_state && req.runLaunch?.session_id && RVT.firstRefresh(data.run_id)) refreshSessionValueTags(req, req.runLaunch.session_id, DEFAULT_WAREHOUSE_ID, req.runLaunch.inspire_database);
    res.json({
      run_id: data.run_id,
      life_cycle_state: state.life_cycle_state || 'UNKNOWN',
      result_state: state.result_state || null,
      state_message: state.state_message || '',
      start_time: data.start_time,
      end_time: data.end_time,
      setup_duration: data.setup_duration,
      execution_duration: data.execution_duration,
      cleanup_duration: data.cleanup_duration,
      run_duration: data.run_duration,
      run_page_url: data.run_page_url,
      run_name: data.run_name,
      tasks,
      // Every run is the App's service principal (REQ-418), so the person who started it is read from the launch record.
      ...(startedByOf(req.runLaunch, req) ? { started_by: startedByOf(req.runLaunch, req) } : {}),
      ...(viewerNoteOf(req.params.runId) ? { viewer_note: viewerNoteOf(req.params.runId) } : {}),
    });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// REQ-629: both value tags of a session's run jobs follow the run: written when a run reaches a terminal state and after each value save.
// A job is written only when a number changed (refreshJobValueTags), so a poll of a finished run costs the reads and no write. Never blocks or fails the caller.
async function refreshSessionValueTags(req, sid, warehouseId, inspireDatabase) {
  try {
    const parsedDb = splitInspireDatabase(inspireDatabase || DEFAULT_INSPIRE_DB);
    const stmt = L.sessionJobsStatement(L.launchTableName(DEFAULT_INSPIRE_DB), sid);
    if (!parsedDb || !stmt || !warehouseId) return;
    const host = resolveHost(req);
    const token = (await appOwnToken()) || req.dbToken;
    const a = await totalsOfSession(req, warehouseId, parsedDb, String(sid));
    const value = await withRates(VT.runValueOf(a.use_cases, a.review), a.specRows);
    const done = { atStake: RVT.unifiedAmount(value), counts: { use_cases: value.n, mvps: value.n_mvps } };
    for (const { job_id } of await launchSql(host, stmt, token)) await RVT.refreshJobValueTags({ dbFetch, host, token, jobId: job_id, ...done });
  } catch (err) {
    console.warn(`[value-tags] the value tags of session ${sid} were not refreshed: ${err.message}`);
  }
}

// SEC-02 (F6): the session a run made, from the launch ledger (the App's own tracking table). Null when the ledger has no row for the run.
async function launchOfRun(req, runId) {
  const table = L.launchTableName(DEFAULT_INSPIRE_DB);
  if (!table || !DEFAULT_WAREHOUSE_ID || !isInt64Id(runId)) return null;
  const rows = await launchSql(resolveHost(req), {
    sql: `SELECT run_id, session_id, inspire_database, launched_by FROM ${table} WHERE run_id = :run_id LIMIT 1`,
    parameters: [{ name: 'run_id', value: String(runId), type: 'BIGINT' }],
  }, await policyReadToken(req));
  return rows[0] || null;
}

// A run's output is the output of its session: the launcher, or a person who may see the session, reads it. A run the ledger cannot place is refused.
async function refuseHiddenRun(req, res, runId) {
  const launch = await launchOfRun(req, runId);
  req.runLaunch = launch;
  const person = String(RP.forwardedPerson(req.headers) || '').trim().toLowerCase();
  if (launch && person && String(launch.launched_by || '').trim().toLowerCase() === person) return false;
  if (launch && isInt64Id(String(launch.session_id || ''))) return refuseHiddenSession(req, res, launch.session_id);
  PM_ERROR.sendFailure(res, 403, SESSION_REFUSAL, { request: 'person', permissions: [], unreadable: [] });
  return true;
}

// runs/get-output refuses a parent run of several tasks; the output is read from one task run: the failed one, else the notebook task, else the last.
async function outputTaskRunId(req, runId) {
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(runId)}`);
    if (!response.ok) return runId;
    const tasks = ((await response.json()).tasks || []).filter((t) => t && t.run_id);
    if (tasks.length < 2) return runId;
    const pick = tasks.find((t) => /FAIL/i.test((t.state || {}).result_state || '')) || tasks.find((t) => t.notebook_task) || tasks[tasks.length - 1];
    return String(pick.run_id);
  } catch (_) {
    return runId;
  }
}

async function onlyTaskRunId(req, runId) {
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(runId)}`);
    const task = response.ok ? ((await response.json()).tasks || []).find((t) => t && t.run_id) : null;
    return task ? String(task.run_id) : '';
  } catch (_) {
    return '';
  }
}

app.get('/api/run/:runId/output', requireToken, async (req, res) => {
  try {
    if (await refuseHiddenRun(req, res, req.params.runId)) return;
    const outputRunId = await outputTaskRunId(req, req.params.runId);
    let response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get-output?run_id=${encodeURIComponent(outputRunId)}`);
    if (response.status === 400 && outputRunId === req.params.runId) {
      const refusal = await response.text();
      const only = /multiple tasks/i.test(refusal) ? await onlyTaskRunId(req, outputRunId) : '';
      if (!only) response = new Response(refusal, { status: 400 });
      else response = await dbFetch(req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get-output?run_id=${encodeURIComponent(only)}`);
    }
    if (!response.ok) {
      const action = `read the output of run ${req.params.runId}`;
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }
    const data = await response.json();
    res.json({
      notebook_output: data.notebook_output,
      metadata: data.metadata,
      error: data.error,
      error_trace: data.error_trace,
    });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/run/:runId/cancel', async (req, res) => {
  const key = 'POST /api/run/:runId/cancel';
  const verdict = await routePolicy.verdictFor(key, req);
  res.json(verdict.allowed ? { allowed: true } : { allowed: false, ...RP.refusalBody(key, verdict.rule, verdict.message) });
});

app.post('/api/run/:runId/cancel', requireToken, async (req, res) => {
  try {
    const response = await dbFetch(req.dbHost, req.dbToken, '/api/2.1/jobs/runs/cancel', {
      method: 'POST',
      body: jsonWithInt64Ids({ run_id: req.params.runId }, ['run_id']),
    });
    if (!response.ok) {
      const action = `cancel run ${req.params.runId}`;
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }
    res.json({ success: true });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  V43 Session & Step Tracking (READY/DONE Protocol)
// ═══════════════════════════════════════════════════

// Poll session status
app.get('/api/inspire/session', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }

    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;

    // Notebook uses individual widget columns (not a single widget_values VARIANT)
    const widgetColsBase = `business_name, inspire_database_name, operation_mode, table_election_mode, use_cases_quality, strategic_goals, business_priorities, business_domains, catalogs, schemas_str, tables_str, generate_choices, generation_path, output_language, sql_generation_per_domain, technical_exclusion_strategy, json_file_path`;
    const widgetColsV08 = `${widgetColsBase}, enriched_business_context, enriched_strategic_goals, enriched_business_priorities, enriched_strategic_initiative, enriched_value_chain, enriched_revenue_model, generation_instructions_section`;
    const widgetColsV13 = `${widgetColsV08}, discovery_type, strategic_context`;
    const widgetColsV14 = `${widgetColsV13}, table_scope`;
    const baseCols = `session_id, processing_status, completed_percent, create_at, last_updated, completed_on, inspire_json, results_json`;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    const where = session_id ? `WHERE session_id = ${String(session_id).trim()} LIMIT 1` : 'ORDER BY create_at DESC LIMIT 1';

    let result;
    const columnSets = [widgetColsV14, widgetColsV13, widgetColsV08, widgetColsBase];
    for (let i = 0; i < columnSets.length; i++) {
      try {
        result = await executeSql(req.dbHost, req.dbToken, warehouse_id, `SELECT ${baseCols}, ${columnSets[i]} FROM ${table} ${where}`);
        break;
      } catch (e1) {
        const msg = String(e1.message || e1);
        const missingColumn = /discovery_type|strategic_context|table_scope|enriched_|generation_instructions_section|UNRESOLVED_COLUMN|FIELD_NOT_FOUND|cannot resolve/i.test(msg);
        if (!missingColumn || i === columnSets.length - 1) throw e1;
      }
    }
    const rows = sqlResultToObjects(result);

    if (rows.length === 0) {
      return res.json({ session: null, message: 'No session found. The notebook may still be initializing.' });
    }

    const session = rows[0];

    // SEC-01 (W7): a session whose scope the person cannot read is not opened: 403, no session content, a table-level SELECT to ask for.
    const hidden = await sessionHiddenFrom(req, session.session_id, session);
    if (hidden) {
      return PM_ERROR.sendFailure(res, 403, sessionRefusalText(hidden),
        { request: 'person', permissions: hidden.permissions, unreadable: hidden.unreadable });
    }

    // Reconstruct widget_values from individual columns for frontend compatibility
    session.widget_values = {
      business: session.business_name || '',
      '00_business_name': session.business_name || '',
      inspire_database: session.inspire_database_name || '',
      operation_mode: session.operation_mode || '',
      '15_operation': session.operation_mode || '',
      table_election_mode: session.table_election_mode || '',
      use_cases_quality: session.use_cases_quality || '',
      strategic_goals: session.strategic_goals || '',
      business_priorities: session.business_priorities || '',
      business_domains: session.business_domains || '',
      catalogs: session.catalogs || '',
      schemas: session.schemas_str || '',
      tables: session.tables_str || '',
      generate: session.generate_choices || '',
      generation_path: session.generation_path || '',
      output_language: session.output_language || '',
      enriched_business_context: session.enriched_business_context || '',
      enriched_strategic_goals: session.enriched_strategic_goals || '',
      enriched_business_priorities: session.enriched_business_priorities || '',
      enriched_strategic_initiative: session.enriched_strategic_initiative || '',
      enriched_value_chain: session.enriched_value_chain || '',
      enriched_revenue_model: session.enriched_revenue_model || '',
      generation_instructions_section: session.generation_instructions_section || '',
      discovery_type: discoveryTypeOf(session.discovery_type) ?? session.discovery_type,
      '03_discovery_type': discoveryTypeOf(session.discovery_type) ?? session.discovery_type,
      strategic_context: session.strategic_context || '',
      '10_strategic_context': session.strategic_context || '',
    };

    // Parse VARIANT fields (may come as object or string)
    for (const field of ['inspire_json', 'results_json']) {
      if (session[field] && typeof session[field] === 'string') {
        try { session[field] = parseExactJson(session[field]); } catch { session[field] = null; }
      } else if (!session[field]) {
        session[field] = null;
      }
    }

    // Parse numeric fields
    session.completed_percent = parseFloat(session.completed_percent) || 0;

    await overlayKilledRun(req, session);
    await attachRunCurrencies(req, inspire_database, [session]);
    await attachEditRights(req, inspire_database, session);
    res.json({ session });
  } catch (err) {
    // Table might not exist yet — return null session
    if (isMissingTableError(err)) {
      return res.json({ session: null, first_run: true });
    }
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// REQ-806 FR-5: a run the platform killed (out of memory, timeout, cancel) never wrote its session row, so the row would read "ready" forever.
// The read answers failed with the platform's own words. Rows already done or failed never cost a lookup; a session's run id is kept for
// SESSION_RUN_TTL_MS, and a run found ended is kept for good (an ended run does not change).
const SESSION_RUN_TTL_MS = 30000;
const sessionRuns = new Map();
const endedRuns = new Map();
function killedRunOutcome(run, status) {
  const life = String(run?.state?.life_cycle_state || '');
  const result = String(run?.state?.result_state || '');
  // A run that ended well but left the row mid-run (not 'ready') never wrote its end either.
  const unwritten = life === 'TERMINATED' && /^SUCCESS/.test(result) && String(status || '').trim().toLowerCase() !== 'ready';
  const ended = life === 'INTERNAL_ERROR' || life === 'SKIPPED' || (life === 'TERMINATED' && !/^SUCCESS/.test(result)) || unwritten;
  if (!ended) return null;
  // REQ-231: the platform words every cancel "cancelled by user", which names no person; a cancel says only that it was cancelled.
  const message = result === 'CANCELED' ? 'The run was cancelled' : String(run.state.state_message || '').trim() || (unwritten ? 'The run ended without saving its results.' : `The run ended: ${result || life}`);
  return { message, canceled: result === 'CANCELED' };
}
async function overlayKilledRun(req, session) {
  if (['done', 'failed'].includes(String(session.processing_status || '').trim().toLowerCase())) return;
  try {
    const sid = String(session.session_id);
    let known = sessionRuns.get(sid);
    if (!known || Date.now() - known.at > SESSION_RUN_TTL_MS) {
      const stmt = L.sessionRunStatement(L.launchTableName(DEFAULT_INSPIRE_DB), sid);
      if (!stmt || !DEFAULT_WAREHOUSE_ID) return;
      const found = await launchSql(resolveHost(req), stmt, await policyReadToken(req));
      known = { at: Date.now(), runId: int64Id(found[0]?.run_id) };
      sessionRuns.set(sid, known);
    }
    if (!known.runId) return;
    let ended = endedRuns.get(known.runId);
    if (!ended) {
      const response = await dbFetch(req.dbHost, (await appOwnToken()) || req.dbToken, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(known.runId)}`);
      if (!response.ok) return;
      ended = killedRunOutcome(parseExactJson(await response.text()), session.processing_status);
      if (!ended) return;
      endedRuns.set(known.runId, ended);
    }
    session.processing_status = 'failed';
    const results = session.results_json || {};
    if (!results.run_status) {
      session.results_json = { ...results, run_status: 'failed', run_message: ended.message, run_failure_kind: ended.canceled ? 'cancelled' : 'error' };
    }
  } catch (err) {
    // The overlay is a courtesy: a lookup that fails leaves the row as it was written.
  }
}

async function readValueRows(req, warehouse_id, sql, parameters) {
  try {
    return sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id, sql, parameters));
  } catch (err) {
    // REQ-180: a catalog that is gone reads as no rows too, like a missing table (it has no baseline to give).
    if (isMissingObjectError(err)) return [];
    throw err;
  }
}

// RC7W-W1a-06 (d00_4b): the KPI baseline of every use case in the given specs from one statement per catalog plus one for all result tables
// (not one per use case). Only result tables that exist are read, so a use case that never measured keeps no baseline.
async function baselinesOf(req, warehouse_id, specRows) {
  const lit = (v) => `'${escapeSqlStringLiteral(v)}'`;
  const ids = new Map();
  for (const row of specRows) {
    const table = VE.parseSpec(row.spec)?.config?.result_table;
    if (table && !resultTableNameError(table)) ids.set(plainTable(table), [...(ids.get(plainTable(table)) || []), String(row.use_case_id)]);
  }
  const catalogs = new Map();
  for (const table of ids.keys()) { const [c, s, t] = table.split('.'); catalogs.set(c, [...(catalogs.get(c) || []), [s, `${t}_summary`]]); }
  const found = new Set();
  for (const [c, list] of catalogs) {
    const rows = await readValueRows(req, warehouse_id, `SELECT table_schema, table_name FROM \`${c}\`.information_schema.tables WHERE table_name IN (${[...new Set(list.map((x) => lit(x[1])))].join(', ')})`);
    for (const r of rows) found.add(`${c}.${r.table_schema}.${r.table_name}`);
  }
  const parts = [...ids].filter(([table]) => found.has(`${table}_summary`)).map(([table, list]) => `(SELECT ${lit(table)} AS t, use_case_id, kpi_baseline, records, kpi_name, kpi_direction FROM ${quoteTable(`${table}_summary`)} `
    + `WHERE use_case_id IN (${[...new Set(list)].map(lit).join(', ')}) QUALIFY ROW_NUMBER() OVER (PARTITION BY use_case_id ORDER BY updated_at DESC NULLS LAST) = 1)`);
  const out = new Map();
  if (!parts.length) return out;
  // opus800 (REQ-800 W04): information_schema lists a summary table the caller may not SELECT (an MVP of another person's run); one refused
  // table must not refuse the whole totals read. One statement when all are readable; on a denial, each table alone and the refused ones give no baseline.
  // REQ-138: a listed summary table of an older shape has no kpi_baseline column (UNRESOLVED_COLUMN); it is skipped the same way, never a 500.
  const unreadable = (err) => PM_ERROR.accessDenied(err) || /UNRESOLVED_COLUMN/.test(String(err && err.message || err));
  const keep = (rows) => { for (const r of rows) out.set(`${r.t}|${r.use_case_id}`, r); };
  try { keep(await readValueRows(req, warehouse_id, parts.join(' UNION ALL '))); } catch (err) {
    if (!unreadable(err)) throw err;
    for (const part of parts) {
      try { keep(await readValueRows(req, warehouse_id, part)); } catch (one) { if (!unreadable(one)) throw one; }
    }
  }
  return out;
}

// REQ-078: the estimate for each use case that has no measured value, and the totals kept apart from measured money.
// With a session_id it answers that run; without one it answers every run (runs by session id) and the total over them.
// `read` holds rows already read for this run ({useCases, specRows, ledgerRows}); without it the run reads its own.
async function estimatesOfSession(req, warehouse_id, parsedDb, sid, read = null) {
  const [useCases, specRows, ledgerRows] = read ? [read.useCases, read.specRows, read.ledgerRows] : await Promise.all([
    readValueRows(req, warehouse_id, VE.useCasesSql(qualifiedInspireTable(parsedDb, '__inspire_usecases'), sid)),
    readValueRows(req, warehouse_id, VE.latestSpecsSql(implementTableName(parsedDb.catalog, parsedDb.schema), sid)),
    readValueRows(req, warehouse_id, valueSessionSql(valueLedgerTable(parsedDb), sid))]);
  const specs = new Map(specRows.map((row) => [String(row.use_case_id), VE.parseSpec(row.spec)]));
  const measured = valueOfSession(ledgerRows).use_cases;
  const baselines = read && read.baselines ? read.baselines : await baselinesOf(req, warehouse_id, specRows);
  const baselineOf = async (resultTable, useCaseId) => {
    const row = baselines.get(`${plainTable(resultTable)}|${useCaseId}`);
    return row && row.kpi_baseline !== null && Number.isFinite(Number(row.kpi_baseline)) ? Number(row.kpi_baseline) : null;
  };
  return VE.estimatesFor({ useCases, specs, measured, baselineOf });
}

app.get('/api/inspire/value/estimates', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    if (session_id === undefined || session_id === '') {
      // The same runs the Start list shows: the latest SESSION_LIST_CAP, newest first.
      const listed = visibleSessionList(req, warehouse_id, parsedDb);
      listed.catch(() => {});
      const values = runValuesOf(req, warehouse_id, parsedDb);
      values.catch(() => {});
      const { rows, truncated, first_run } = await listed;
      const sids = rows.slice(0, SESSION_LIST_CAP).map((row) => String(row.session_id)).filter((sid) => !invalidSessionId(sid));
      const [answers, { all, byRun }] = await Promise.all([Promise.all(sids.map((sid) => estimatesOfSession(req, warehouse_id, parsedDb, sid))), values]);
      const runs = Object.fromEntries(sids.map((sid, i) => [sid, answers[i]]));
      return res.json({ runs, totals: VE.mergeTotals(answers.map((answer) => answer.totals)), run_value: all, run_values: byRun, truncated, first_run, cap: SESSION_LIST_CAP, disclaimer: VALUE_DISCLAIMER.full });
    }
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (await refuseHiddenSession(req, res, session_id)) return;
    const sid = String(session_id).trim();
    const read = await valueRowsOf(req, warehouse_id, parsedDb, sid);
    const one = await totalsOfSession(req, warehouse_id, parsedDb, sid, read);
    res.json({ ...one.estimates, run_value: await withRates(VT.runValueOf(one.use_cases, one.review), one.specRows), disclaimer: VALUE_DISCLAIMER.full });
  } catch (err) {
    PM_ERROR.sendFailure(res, PM_ERROR.failureStatus(err), err.message);
  }
});

// RC7W-W3-05: the figures of one run, the same function the Start card's run list reads.
app.get('/api/inspire/run-figures', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb || !warehouse_id || invalidSessionId(session_id)) return res.status(400).json({ error: 'inspire_database, warehouse_id and a numeric session_id required.' });
    const figures = runFigures((statement) => readValueRows(req, warehouse_id, statement.sql, statement.parameters), qualifiedInspireTable(parsedDb, '__inspire_usecases'), String(session_id).trim());
    figures.catch(() => {});
    if (await refuseHiddenSession(req, res, session_id)) return;
    res.json(await figures);
  } catch (err) {
    PM_ERROR.sendFailure(res, PM_ERROR.failureStatus(err), err.message);
  }
});

app.get('/api/inspire/value', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id and session_id required.' });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (await refuseHiddenSession(req, res, session_id)) return;
    res.json({ ...valueOfSession(await readValueRows(req, warehouse_id, valueSessionSql(valueLedgerTable(parsedDb), String(session_id).trim()))), disclaimer: VALUE_DISCLAIMER.full });
  } catch (err) {
    PM_ERROR.sendFailure(res, PM_ERROR.failureStatus(err), err.message);
  }
});

// REQ-439: run and all-runs totals that include the values saved through Calculate (see lib/valueTotals.js).
// Every per-session statement is sent once. ids is one run id, or the list of runs of the all-runs read: the list form reads every run
// in one statement and the rows carry session_id, which splitBySession uses to hand each run its own rows.
async function valueRowsOf(req, warehouse_id, parsedDb, ids) {
  const latest = VT.answersSql(qualifiedInspireTable(parsedDb, '__inspire_value_answers'), ids);
  const [answerRows, tables, useCases, specRows, ledgerRows] = await Promise.all([
    readValueRows(req, warehouse_id, latest.sql, latest.parameters),
    VT.readTables((sql) => readValueRows(req, warehouse_id, sql), qualifiedInspireTable(parsedDb, '__inspire_usecases'), ids),
    readValueRows(req, warehouse_id, VE.useCasesSql(qualifiedInspireTable(parsedDb, '__inspire_usecases'), ids)),
    readValueRows(req, warehouse_id, VE.latestSpecsSql(implementTableName(parsedDb.catalog, parsedDb.schema), ids)),
    readValueRows(req, warehouse_id, valueSessionSql(valueLedgerTable(parsedDb), ids)),
  ]);
  return { answerRows, tables, useCases, specRows, ledgerRows };
}
const splitBySession = (rows, sid) => Object.fromEntries(Object.entries(rows).map(([kind, list]) => [kind, list.filter((row) => String(row.session_id) === sid)]));

async function totalsOfSession(req, warehouse_id, parsedDb, sid, rows = null) {
  const read = rows || await valueRowsOf(req, warehouse_id, parsedDb, sid);
  const saved = new Map(read.answerRows.map((row) => [String(row.use_case_id), VA_ANSWERS.versionOf(row)]));
  const noTable = new Set(read.tables.filter((row) => !String(row.primary_table || '').trim()).map((row) => String(row.id)));
  const estimated = await estimatesOfSession(req, warehouse_id, parsedDb, sid, read);
  const estimates = estimated.use_cases;
  const measured = await implementApi.measuredYearlyOf(req, warehouse_id, sid, parsedDb, { ledgerRows: read.ledgerRows, specRows: read.specRows, tableRows: read.tables, scopeTexts: read.scopeTexts, basisOf: read.basisOf, baselines: read.baselines });
  const tables = Object.fromEntries(read.tables.map((row) => [String(row.id), String(row.primary_table || '')]));
  const review = VR_REVIEW.savedReviewOf(read.answerRows, VA_ANSWERS.versionOf);
  return { ...VT.runOf({ ids: read.tables.map((row) => String(row.id)), saved, estimates, measured, noTable, tables, ledger: valueOfSession(read.ledgerRows).use_cases, builds: Object.fromEntries(read.specRows.map((r) => [String(r.use_case_id), r.status])), review }), estimates: estimated, specRows: read.specRows };
}

// FX-34 (W16 D2/D3/D9): the run value of every run the Start list shows and of all of them, computed once by valueTotals. /value/totals,
// /value/estimates answers from here too, so the Start banner, bars and cards never disagree.
async function runValuesOf(req, warehouse_id, parsedDb) {
  // RC6-SET-02: the runs list is the newest SESSION_LIST_CAP; the all-runs total counts the latest run of every business (rank 1) among every run.
  const { rows, truncated, first_run } = await visibleSessionList(req, warehouse_id, parsedDb, PORTFOLIO_RUN_CAP);
  const valid = rows.filter((row) => !invalidSessionId(row.session_id));
  const sessions = valid.slice(0, SESSION_LIST_CAP);
  const counted = valid.filter((row) => !(row.business_rank > 1)).map((row) => String(row.session_id));
  // G17: the Start list shows every run, so the runs past the cap carry their run value too (more_runs), and the run cards add up to `all`.
  const sids = [...new Set(valid.map((row) => String(row.session_id)))];
  // K16-01: the Table Scope of every run in one read and one basis memo, so the measured values of N runs do not send N+ statements.
  const [read, scopeRows] = sids.length ? await Promise.all([valueRowsOf(req, warehouse_id, parsedDb, sids),
    readValueRows(req, warehouse_id, `SELECT session_id, table_scope FROM ${qualifiedInspireTable(parsedDb, '__inspire_session')} WHERE session_id IN (${sids.join(', ')})`)]) : [null, []];
  const scopeTexts = new Map(scopeRows.map((row) => [String(row.session_id), row.table_scope]));
  const basisOf = new Map();
  const baselines = read ? await baselinesOf(req, warehouse_id, read.specRows) : new Map();
  const answers = await Promise.all(sids.map((sid) => totalsOfSession(req, warehouse_id, parsedDb, sid, { ...splitBySession(read, sid), scopeTexts, basisOf, baselines })));
  const values = await Promise.all(answers.map((a) => withRates(VT.runValueOf(a.use_cases, a.review), a.specRows)));
  const at = (sid) => sids.indexOf(String(sid));
  const runOf = (row) => ({ session_id: String(row.session_id), name: row.business_name || '', created_at: row.create_at ?? null,
    ...values[at(row.session_id)], run_value: values[at(row.session_id)] });
  const runs = sessions.map(runOf);
  const more_runs = valid.slice(SESSION_LIST_CAP).map(runOf);
  return { runs, more_runs, all: await withRates(VT.mergedRunValueOf(counted.map((sid) => answers[at(sid)].use_cases)), counted.flatMap((sid) => answers[at(sid)].specRows)), truncated, first_run,
    byRun: Object.fromEntries(sessions.map((row) => [String(row.session_id), values[at(row.session_id)]])), answers, sids };
}

const VALUE_TOTALS_CACHE = new Map();
const valueTotalsTtlMs = () => (process.env.INSPIRE_VALUE_TOTALS_TTL_MS === undefined ? 30000 : Number(process.env.INSPIRE_VALUE_TOTALS_TTL_MS) || 0);
app.get('/api/inspire/value/totals', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    if (session_id === undefined || session_id === '') {
      // RC7W-W1a-06: the all-runs read walks every run, so the answer is kept per person and database for a short TTL (and shared by reads in flight).
      const key = `${RP.forwardedPerson(req.headers)}|${inspire_database}|${warehouse_id}`;
      const kept = VALUE_TOTALS_CACHE.get(key);
      if (!kept || Date.now() - kept.at >= valueTotalsTtlMs()) {
        const promise = runValuesOf(req, warehouse_id, parsedDb);
        VALUE_TOTALS_CACHE.set(key, { at: Date.now(), promise });
        promise.catch(() => VALUE_TOTALS_CACHE.delete(key));
      }
      const { runs, more_runs, all, truncated, first_run } = await VALUE_TOTALS_CACHE.get(key).promise;
      return res.json({ runs, more_runs, all, truncated, first_run, cap: SESSION_LIST_CAP, disclaimer: VALUE_DISCLAIMER.full });
    }
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (await refuseHiddenSession(req, res, session_id)) return;
    const { estimates: _estimates, specRows, ...one } = await totalsOfSession(req, warehouse_id, parsedDb, String(session_id).trim());
    res.json({ ...one, run_value: await withRates(VT.runValueOf(one.use_cases, one.review), specRows), disclaimer: VALUE_DISCLAIMER.full });
  } catch (err) {
    PM_ERROR.sendFailure(res, PM_ERROR.failureStatus(err), err.message);
  }
});

// Get step delta (new steps since last poll)
app.get('/api/inspire/steps', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id, since } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }

    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_step\``;
    if (since && !isTimestampText(since)) {
      return res.status(400).json({ error: 'since must be a timestamp such as 2026-01-31T12:00:00.000Z.' });
    }
    if (await refuseHiddenSession(req, res, session_id)) return;
    const result = await queryStepRows((sql, parameters) => executeSql(req.dbHost, req.dbToken, warehouse_id, sql, parameters), table, session_id, since);
    const steps = sqlResultToObjects(result);

    // Parse result_json and progress_increment for each step
    for (const step of steps) {
      try { step.result_json = parseExactJson(step.result_json); } catch { step.result_json = null; }
      step.progress_increment = parseFloat(step.progress_increment) || 0;
    }

    res.json({ steps, count: steps.length });
  } catch (err) {
    if (isMissingTableError(err)) {
      return res.json({ steps: [], count: 0, first_run: true });
    }
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/inspire/stage-durations', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb || !warehouse_id) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    if (await refuseHiddenSession(req, res, session_id)) return;
    const statement = stageBusyStatement(`\`${parsedDb.catalog}\`.\`${parsedDb.schema}\`.\`__inspire_step_ledger\``, session_id);
    const rows = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id, statement.sql, statement.parameters));
    res.json({ stages: stageBusyOf(rows) });
  } catch (err) {
    if (isMissingTableError(err)) return res.json({ stages: [] });
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// Build progressive results from __inspire_step result_json (no need to wait for final results_json)
app.get('/api/inspire/step-results', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id, and session_id required.' });
    }

    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const stepTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_step\``;
    const sessionTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;
    if (await refuseHiddenSession(req, res, session_id)) return;

    // Fetch all ended_success steps that carry payload data
    const sql = `SELECT step_id, stage_name, step_name, status, result_json FROM ${stepTable} WHERE session_id = ${session_id} AND status IN (${LIVE_STEP_STATUSES.map((st) => `'${escapeSqlStringLiteral(st)}'`).join(', ')}) ORDER BY last_updated, step_id`;
    const runResults = runResultsStatement(sessionTable, session_id);

    const [result, sessionRows] = await Promise.all([
      executeSql(req.dbHost, req.dbToken, warehouse_id, sql),
      executeSql(req.dbHost, req.dbToken, warehouse_id, runResults.sql, runResults.parameters).then(sqlResultToObjects),
    ]);
    const steps = sqlResultToObjects(result);
    const runStart = runStartStatement(`\`${catalog}\`.\`${schema}\`.\`__inspire_step_ledger\``, session_id);
    const runStartedAt = await executeSql(req.dbHost, req.dbToken, warehouse_id, runStart.sql, runStart.parameters).then((r) => sqlResultToObjects(r)[0]?.run_started_at ?? null).catch(() => null);
    const executiveSummary = executiveSummaryOf(parseResultsJson(sessionRows[0]?.results_json));

    // Parse result_json for each step
    for (const step of steps) {
      try {
        if (step.result_json && typeof step.result_json === 'string') {
          step.result_json = parseExactJson(step.result_json);
        }
      } catch { step.result_json = null; }
    }

    const allUcs = liveUseCasesOf(steps);
    const domains = liveDomainsOf(allUcs);

    const progressiveResults = {
      executive_summary: executiveSummary,
      domains_summary: domains.map(d => `${d.domain_name}: ${d.use_cases.length} use cases`).join(', '),
      domains,
      table_registry: {},
      column_registry: {},
      _progressive: true,
      _use_case_count: allUcs.length,
      _step_count: steps.length,
      ttfuc_s: ttfucSeconds(steps, runStartedAt),
      first_use_case_at: firstUseCaseAt(steps), // REQ-590: when the first use case landed on the board (null until one has)
    };

    console.log(`   📊 step-results: ${plural(allUcs.length, 'use case')} from ${plural(steps.length, 'step')}, ${plural(domains.length, 'domain')}`);
    res.json({ results: progressiveResults, session_id });
  } catch (err) {
    if (isMissingTableError(err)) {
      return res.json({ results: null, first_run: true });
    }
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// The Table Scope of each session the use-case rows belong to, read from __inspire_session with the person's sign-in. A session whose
// Table Scope cannot be read maps to no entry, so its use cases show that the Data Filters could not be read, never that there are none.
async function tableScopesOfRows(req, warehouseId, catalog, schema, rows) {
  const ids = [...new Set(rows.map((r) => int64Id(r.session_id)).filter(Boolean))];
  if (!ids.length) return new Map();
  const sql = `SELECT CAST(session_id AS STRING) AS session_id, table_scope FROM \`${catalog}\`.\`${schema}\`.\`__inspire_session\` WHERE session_id IN (${ids.join(', ')})`;
  try {
    const result = await executeSql(req.dbHost, req.dbToken, warehouseId, sql);
    return scopesOfSessions(sqlResultToObjects(result).map((r) => [r.session_id, r.table_scope]));
  } catch (err) {
    console.warn(`usecases: the Data Filters of the sessions could not be read, so their use cases say so: ${err.message}`);
    return new Map();
  }
}

// REQ-389: the Table Scope each use case's latest built version read, keyed by session and use case. A build that chose its own scope on
// the Data step has it in its spec; a use case no build chose for has no entry, so its Discover run's scope is shown. When the build record
// cannot be read, no entry is known: those use cases show the Discover run's scope and carry unread, so the App says so.
async function builtScopesOfRows(req, warehouseId, catalog, schema, rows) {
  const sids = [...new Set(rows.map((r) => int64Id(r.session_id)).filter(Boolean))];
  const built = new Map();
  const framings = new Map();
  if (!sids.length) return { built, framings, unread: false };
  try {
    const history = new Map();
    const sql = latestBuiltRowsSql(implementTableName(catalog, schema), sids);
    for (const row of sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, sql)).map(parseImplementRow)) {
      const key = `${row.session_id}|${row.use_case_id}`;
      history.set(key, [...(history.get(key) || []), row]);
    }
    for (const [key, versions] of history) {
      const scope = builtTableScopeOf(versions);
      if (scope !== undefined) built.set(key, scope);
      const framing = builtFramingOf(versions);
      if (framing !== undefined) framings.set(key, framing);
    }
    return { built, framings, unread: false };
  } catch (err) {
    console.warn(`usecases: the scope the latest build read could not be read, so the Discover run's Data Filters are shown: ${err.message}`);
    return { built, framings, unread: true };
  }
}

// REQ-619: the agent-only prompt columns (code_structure_mandate is 33 KB of a 45 KB row) are read by the build through its own query, never by a page.
const AGENT_ONLY_USE_CASE_COLUMNS = 'code_structure_mandate, directly_involved_schema, foreign_key_relationships, available_tables_listing, technique_implementation_guidance';
// Get use cases from __inspire_usecases table (final polished data)
app.get('/api/inspire/usecases', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id, all_sessions, limit: limitRaw } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }
    const listAll =
      String(all_sessions || '').toLowerCase() === '1' ||
      String(all_sessions || '').toLowerCase() === 'true';
    if (!listAll && (session_id == null || String(session_id).trim() === '')) {
      return res.status(400).json({
        error: 'session_id required, or pass all_sessions=1 to list use cases from every session.',
      });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
    if (!listAll && await refuseHiddenSession(req, res, session_id)) return;
    let sql;
    if (listAll) {
      const lim = Math.min(Math.max(parseInt(String(limitRaw || '300'), 10) || 300, 1), 1000);
      // SEC-02 (F4): only the sessions this person may see are read.
      const shownIds = (await visibleSessionList(req, warehouse_id, parsedDb, sessionListCap(true))).rows.map((r) => String(r.session_id)).filter((id) => /^\d+$/.test(id));
      if (!shownIds.length) return res.json({ usecases: [], count: 0, all_sessions: true });
      sql = `SELECT * EXCEPT (${AGENT_ONLY_USE_CASE_COLUMNS}) FROM ${table} WHERE session_id IN (${shownIds.join(', ')}) ORDER BY session_id DESC, id LIMIT ${lim}`;
    } else {
      sql = `SELECT * EXCEPT (${AGENT_ONLY_USE_CASE_COLUMNS}) FROM ${table} WHERE session_id = ${session_id} ORDER BY id`;
    }
    // REQ-1389: one session's scope reads need only its id, so they start with the rows read and the Review list waits on one warehouse round, not two.
    // A cross-session list learns its session ids from the rows (the shown sessions are capped, the rows are limited), so it reads them after.
    const scopeReads = (scopeRows) => Promise.all([
      tableScopesOfRows(req, warehouse_id, catalog, schema, scopeRows),
      builtScopesOfRows(req, warehouse_id, catalog, schema, scopeRows),
    ]);
    const early = listAll ? null : scopeReads([{ session_id }]);
    early?.catch(() => {}); // both reads catch their own failures; this only keeps a failed rows read from leaving it unhandled
    const result = await executeSql(req.dbHost, req.dbToken, warehouse_id, sql);
    const rows = sqlResultToObjects(result);
    // Normalize tracking table snake_case → frontend Title Case
    for (const row of rows) {
      row.No = row.id || '';
      row.original_name = row.use_case || row.Name || '';
      row.Name = row.user_use_case_name || row.original_name;
      row.docs_generated_at = row.docs_generated_at || null;
      row.short_name = row.short_name || row.use_case || '';
      row['Business Domain'] = row.business_domain || '';
      row.Subdomain = row.subdomain || '';
      row.Statement = row.statement || row.description || '';
      row.Solution = row.solution || '';
      row['Business Value'] = row.business_value || '';
      row.Beneficiary = row.beneficiary || '';
      row.Sponsor = row.sponsor || '';
      row.Priority = row.priority_score ? (row.priority_score >= 4 ? 'Very High' : row.priority_score >= 3 ? 'High' : row.priority_score >= 2 ? 'Medium' : 'Low') : '';
      row.Quality = row.quality_score ? (row.quality_score >= 4 ? 'Very High' : row.quality_score >= 3 ? 'High' : row.quality_score >= 2 ? 'Medium' : 'Low') : '';
      row.type = row.type || '';
      row['Analytics Technique'] = row.analytics_technique || '';
      row['Business Priority Alignment'] = row.business_priority_alignment || '';
      row['Tables Involved'] = row.tables_involved || '';
      row['Primary Table'] = row.primary_table || '';
      row.notebook_path = row.notebook_path || row.NOTEBOOK_PATH || row.Notebook_Path || '';
      row.genie_instruction = stripAiDemoDisclaimerHtml(
        row.genie_instruction || row.GENIE_INSTRUCTION || row.Genie_Instruction || '',
      );
      row['Technical Design'] = row.high_level_design || '';
      row._domain = row.business_domain || '';
      row['Idea Theme'] = row.idea_theme || '';
      row['BoB Score'] = row.bob_score != null && row.bob_score !== '' ? row.bob_score : '';
      row['BoB Technical'] = row.bob_tier1_score != null && row.bob_tier1_score !== '' ? row.bob_tier1_score : '';
      row['BoB Business'] = row.bob_tier2_score != null && row.bob_tier2_score !== '' ? row.bob_tier2_score : '';
      row['BoB PBA'] = row.bob_tier3_score != null && row.bob_tier3_score !== '' ? row.bob_tier3_score : '';
      const hgc = (row.has_genie_code || '').toString().trim();
      row.has_genie_code_flag = hgc === 'Y' || hgc === 'Yes';
      row.generate_genie_code_instruction = row.generate_genie_code_instruction || '';
      // v1.2.0 tracking columns — nullable on older sessions.
      row.quality = row.quality ?? null;
      row.quality_mode = row.quality_mode ?? null;
      row.elite_status = row.elite_status ?? null;
      row.elite_score = row.elite_score ?? null;
      row.elite_assessment = row.elite_assessment ?? null;
      row.selection_flags = row.selection_flags ?? null;
      normalizeV130UseCaseFields(row);
      // REQ-587 D587-2: the card a use case was merged into, and the cross-domain mark, for the "merged into X" note and the marker.
      row.merged_into = row.merged_into ? String(row.merged_into) : null;
      row.cross_domain = row.cross_domain === true || /^(true|y|yes|1)$/i.test(String(row.cross_domain ?? '').trim());
    }
    console.log(
      listAll
        ? `   📋 usecases: ${plural(rows.length, 'row')} (all_sessions, limit applied)`
        : `   📋 usecases: ${plural(rows.length, 'row')} for session ${session_id}`
    );
    // REQ-171: each use case carries the Data Filters of its session's Table Scope, so the App shows them on the use case.
    // REQ-1389: the two reads depend only on the rows' session ids, so they share one warehouse round (the Review list waited on both in turn).
    const [sessionScopes, builtScopes] = await (early || scopeReads(rows));
    for (const row of rows) {
      const chosen = builtScopes.built.get(`${row.session_id}|${row.id}`);
      const scopes = chosen !== undefined ? chosen : sessionScopes.get(String(row.session_id));
      row.data_filters = scopes === undefined ? null : dataFiltersOf(row, scopes);
      row.build_scope_unread = builtScopes.unread;
      // REQ-389 (R49): the App's use case text is the text the latest build carried; a use case no build framed keeps its Discover statement.
      Object.assign(row, builtTextOf(builtScopes.framings.get(`${row.session_id}|${row.id}`)));
    }
    res.json({ usecases: rows, count: rows.length, all_sessions: listAll });
  } catch (err) {
    if (isMissingTableError(err)) {
      return res.json({ usecases: [], count: 0, first_run: true });
    }
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.post('/api/inspire/usecase-name', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id, use_case_id, name: rawName } = req.body || {};
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id are required.' });
    }
    const sidStr = int64Id(session_id);
    if (!sidStr) return res.status(400).json({ error: 'session_id must be a numeric go/inspire session id.' });
    const id = String(use_case_id ?? '').trim();
    if (!/^[a-zA-Z0-9_.\-]+$/.test(id)) return res.status(400).json({ error: USE_CASE_ID_SHAPE });
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    const { name, error } = normalizeUseCaseName(rawName);
    if (error) return res.status(400).json({ error });
    const table = `\`${parsedDb.catalog}\`.\`${parsedDb.schema}\`.\`__inspire_usecases\``;
    await ensureTableColumns(req.dbHost, req.dbToken, warehouse_id, table, [['user_use_case_name', 'STRING']]);
    const stmt = renameStatement(table, sidStr, id, name);
    await executeSql(req.dbHost, req.dbToken, warehouse_id, stmt.sql, stmt.parameters);
    console.log(`   ✏️ use case name: session=${sidStr}, use_case=${id}, ${name ? 'renamed' : 'cleared'}`);
    res.json({ success: true, session_id: sidStr, use_case_id: id, name });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ACK: set processing_status = 'done'
app.post('/api/inspire/ack', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.body;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id, and session_id required.' });
    }

    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    // SEC-10 (c23): only a person who may see the session acknowledges it; the database is the App's own (the SEC-07 middleware).
    if (await refuseHiddenSession(req, res, session_id)) return;
    const { catalog, schema } = parsedDb;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;
    const sql = `UPDATE ${table} SET processing_status = 'done' WHERE session_id = ${session_id} AND processing_status = 'ready'`;

    await executeSql(req.dbHost, req.dbToken, warehouse_id, sql);
    console.log(`   ✅ ACK sent for session ${session_id}`);
    res.json({ success: true });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

function feedbackTables(inspire_database) {
  const parsedDb = splitInspireDatabase(inspire_database);
  if (!parsedDb) return null;
  const prefix = `\`${parsedDb.catalog}\`.\`${parsedDb.schema}\``;
  return { feedback: `${prefix}.\`__inspire_feedback\``, session: `${prefix}.\`__inspire_session\`` };
}

app.post('/api/inspire/feedback', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id } = req.body || {};
    const tables = feedbackTables(inspire_database);
    if (!tables || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database (catalog.schema) and warehouse_id required.' });
    }
    const values = validateFeedbackBody(req.body);
    // SEC-13 (c23): the visibility check comes first, so a hidden session and one that does not exist answer the same 403 and nothing is written.
    if (await refuseHiddenSession(req, res, values.sessionId)) return;
    const lookup = sessionBusinessStatement(tables.session, values.sessionId);
    const sessionRows = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id, lookup.sql, lookup.parameters));
    if (!sessionRows.length) return res.status(404).json({ error: `Session ${values.sessionId} not found.` });
    const insert = feedbackInsertStatement(tables.feedback, values, sessionRows[0].business_name, (await personOf(req)).username);
    await executeSql(req.dbHost, req.dbToken, warehouse_id, insert.sql, insert.parameters);
    res.json({ success: true, available: true, status: values.status, use_case_key: values.useCaseKey });
  } catch (err) {
    if (err.statusCode === 400) return PM_ERROR.sendFailure(res, 400, err.message);
    if (isMissingTableError(err)) return res.status(409).json({ available: false, error: FEEDBACK_NOT_AVAILABLE });
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/inspire/feedback', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, business_name } = req.query;
    const tables = feedbackTables(inspire_database);
    if (!tables || !warehouse_id || !String(business_name || '').trim()) {
      return res.status(400).json({ error: 'inspire_database (catalog.schema), warehouse_id and business_name required.' });
    }
    // SEC-02 (F4): feedback on a session this person may not see is left out, so the business's sessions are checked first.
    const business = String(business_name).trim().toLowerCase();
    const parsedDb = splitInspireDatabase(inspire_database);
    const listed = parsedDb ? (await visibleSessionList(req, warehouse_id, parsedDb, sessionListCap(true))).rows : [];
    const shown = new Set(listed.filter((r) => String(r.business_name || '').trim().toLowerCase() === business).map((r) => String(r.session_id)));
    if (!shown.size) return res.json({ available: true, history: [], latest: [] });
    const query = feedbackHistoryStatement(tables.feedback, business_name);
    const history = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id, query.sql, query.parameters))
      .filter((r) => shown.has(String(r.session_id)));
    res.json({ available: true, history, latest: latestFeedbackByKey(history) });
  } catch (err) {
    if (isMissingTableError(err)) return res.json({ available: false, history: [], latest: [], message: FEEDBACK_NOT_AVAILABLE });
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});


const implementApi = registerImplementRoutes(app, {
  requireToken,
  executeSql,
  sqlResultToObjects,
  dbFetch,
  fetchInspireSessionWidgetRow,
  notebookParamsFromSessionForGenerateRun,
  triggerInspireNotebookJob,
  splitInspireDatabase,
  databricksJobRunUrl,
  ensureTableColumns,
  runRoute1GenieFlagUpdates,
  hostedRun,
  runDefaults: () => ({ inspireDatabase: DEFAULT_INSPIRE_DB, warehouseId: DEFAULT_WAREHOUSE_ID }),
  appToken: appOwnToken,
  labelProgress,
  appId: SP_CLIENT_ID,
  sessionHidden,
  visibleSessions: visibleSessionsOf,
  sessionListOf,
  isManager,
  onValueSaved: refreshSessionValueTags,
});

registerMacroRoutes(app, { requireToken, executeSql, sqlResultToObjects, fetchImpl: fetch, now: () => new Date() });

// c33 (REQ-577, REQ-578): the adapters the wizard route modules use (lib/wizPlanRoutes.js lane B, lib/matchRoutes.js lane C). Base-owned.
// launchRun: one POST /api/run launch (the same checks and job as the launch form) for a body { params, notebook_path, cluster_id, profile_id };
// answers { status, body } instead of writing the response, so a route can launch and then record what it launched.
async function wizLaunchRun(req, body = {}) {
  let status = 200;
  let sent = null;
  const res = { status(code) { status = code; return res; }, json(data) { sent = data; return res; } };
  const params = { ...(body.params || {}) };
  // RC7W-W2-08: the App's own timer has no sign-in to check the owner's reads with, so the run stays queued until the owner's next request launches it.
  if (!forwardedTokenOf(req)) return { status: 503, body: { error: 'The run waits for your next visit, so go/inspire can check what you can read.' }, params };
  await launchDiscover(req, res, { params, notebook_path: body.notebook_path, cluster_id: body.cluster_id, profileId: String(body.profile_id || '') });
  return { status, body: sent, params };
}
// chatModel: the first chat model the App can call, at most WIZ_MODEL_TRIES tried in order. { endpoint, got } or { reason }.
// The same loop as askChatModel in implementRoutes.js (owned by the agent lane, so it is not shared from there).
const WIZ_MODEL_TRIES = 3;
async function wizChatModel(req, messages, maxTokens, opts) {
  try {
    const token = (await appOwnToken()) || req.dbToken;
    const call = (method, apiPath, body) => jsonOf(dbFetch, req.dbHost, token, apiPath, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const key = opts && opts.fast ? 'wizModelsFast' : 'wizModels'; // the endpoint list is read once per request
    return await chatByRank(call, messages, maxTokens, WIZ_MODEL_TRIES, { ...opts, list: await (req[key] ||= appChatModels(call, {}, opts).catch((e) => { req[key] = null; throw e; })) });
  } catch (err) {
    return { reason: 'The model could not be reached.' };
  }
}
// readRun: the job run as the App reads it (life_cycle_state, result_state). { ok, status, data }.
async function wizReadRun(req, runId) {
  return jsonOf(dbFetch, req.dbHost, (await appOwnToken()) || req.dbToken, `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(String(runId))}`);
}
const wizDeps = { requireToken, labelProgress, executeSql, ensureTableColumns, sqlResultToObjects, chatModel: wizChatModel, launchRun: wizLaunchRun, readRun: wizReadRun, now: () => new Date() };
registerWizPlanRoutes(app, wizDeps);
registerScopeCountsRoutes(app, wizDeps);
registerScopeDomainsRoute(app, wizDeps);
registerScopeAssignRoute(app, wizDeps);
registerScopeClassifyRoute(app, wizDeps);
registerCandidateRoutes(app, wizDeps);
// d6 (REQ-587): the run plan store and launcher queue. The timer, and a run of someone else, use a request of the App's own that names the owner as the launcher.
async function wizCancelRun(req, runId) {
  const response = await dbFetch(req.dbHost, (await appOwnToken()) || req.dbToken, '/api/2.1/jobs/runs/cancel', { method: 'POST', body: jsonWithInt64Ids({ run_id: runId }, ['run_id']) });
  return { ok: response.ok };
}
const runPlanApi = registerRunPlanRoutes(app, { ...wizDeps, cancelRun: wizCancelRun }, {
  requireToken,
  appReqFor: async () => {
    const dbToken = (await appOwnToken()) || '';
    const dbHost = resolveHost({ headers: {} });
    return (owner) => ({ headers: owner ? { 'x-forwarded-email': owner } : {}, dbHost, dbToken, policyKey: 'POST /api/inspire/runplans/launch', body: {}, query: {} });
  },
  person: (req) => RP.forwardedPerson((req && req.headers) || {}),
  defaults: () => ({ inspireDatabase: DEFAULT_INSPIRE_DB, warehouseId: DEFAULT_WAREHOUSE_ID }),
});
registerMatchRoutes(app, { ...wizDeps, launchPlan: async (req, extra) => runPlanApi.plans.launch(await runPlanApi.ctxOf(req, extra)) });
registerLabelProgressRoute(app, { requireToken, progress: labelProgress });

/**
 * Sync Route 1 flags to Delta while selecting (debounced in UI). Same SQL as generate-genie minus the job.
 * use_case_ids may be empty → only clears generate_genie_code_instruction to 'No' for the session.
 */
app.post('/api/inspire/sync-genie-flags', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id, use_case_ids: useCaseIdsRaw } = req.body || {};
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id are required.' });
    }
    const sidStr = int64Id(session_id);
    if (!sidStr) {
      return res.status(400).json({ error: 'session_id must be a numeric go/inspire session id.' });
    }
    const use_case_ids = Array.isArray(useCaseIdsRaw)
      ? useCaseIdsRaw.map((x) => String(x).trim()).filter(Boolean)
      : [];
    if (use_case_ids.length > 50) {
      return res.status(400).json({ error: 'At most 50 use cases per sync.' });
    }
    const safeIds = use_case_ids.filter((id) => /^[a-zA-Z0-9_.\-]+$/.test(id));
    if (safeIds.length !== use_case_ids.length && use_case_ids.length > 0) {
      return res.status(400).json({
        error: USE_CASE_ID_SHAPE,
      });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    await runRoute1GenieFlagUpdates(req.dbHost, req.dbToken, warehouse_id, catalog, schema, sidStr, safeIds);
    console.log(`   🧞 sync-genie-flags: session=${sidStr}, flagged=${safeIds.length}`);
    res.json({ success: true, session_id: sidStr, flagged_use_case_ids: safeIds });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

/**
 * Progress for Genie regen on selected use cases only: rows still flagged generate_genie_code_instruction=Yes.
 * (Using "not Yes" as "done" wrongly showed 100% for already-finished rows before a new run.)
 * Optional run_id adds Jobs API life_cycle_state for the notebook run.
 */
app.get('/api/inspire/genie-progress', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id, use_case_ids, run_id } = req.query;
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id, and session_id required.' });
    }
    const sidStr = int64Id(session_id);
    if (!sidStr) {
      return res.status(400).json({ error: 'session_id must be numeric.' });
    }
    const ids = String(use_case_ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (ids.length === 0) {
      return res.status(400).json({ error: 'use_case_ids required (comma-separated tracking ids).' });
    }
    if (ids.length > 50) {
      return res.status(400).json({ error: 'At most 50 ids.' });
    }
    const safeIds = ids.filter((id) => /^[a-zA-Z0-9_.\-]+$/.test(id));
    if (safeIds.length !== ids.length) {
      return res.status(400).json({ error: 'Invalid use_case_ids.' });
    }
    const parsedDb = splitInspireDatabase(String(inspire_database));
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const ucTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
    if (await refuseHiddenSession(req, res, sidStr)) return;
    const inList = safeIds.map((id) => `'${escapeSqlStringLiteral(id)}'`).join(',');
    const sql = `SELECT
        CAST(COUNT(*) AS INT) AS selected_total,
        CAST(SUM(CASE WHEN UPPER(TRIM(COALESCE(generate_genie_code_instruction, 'No'))) = 'YES' THEN 1 ELSE 0 END) AS INT) AS remaining_yes
      FROM ${ucTable}
      WHERE session_id = ${sidStr} AND id IN (${inList})`;
    const rows = await readValueRows(req, warehouse_id, sql);
    const row = rows[0] || {};
    const total = Number(row.selected_total) || 0;
    const remainingYes = Number(row.remaining_yes) || 0;
    const done = Math.max(0, total - remainingYes);
    const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

    let run_life_cycle_state = null;
    let run_result_state = null;
    if (run_id && String(run_id).trim()) {
      const jr = await dbFetch(
        req.dbHost,
        req.dbToken,
        `/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(String(run_id).trim())}`,
      );
      if (jr.ok) {
        try {
          const j = await jr.json();
          run_life_cycle_state = j.state?.life_cycle_state ?? null;
          run_result_state = j.state?.result_state ?? j.status?.state ?? null;
        } catch { /* ignore */ }
      }
    }

    res.json({
      session_id: sidStr,
      selected_total: total,
      remaining_yes: remainingYes,
      /** Rows among selected that are no longer flagged Yes (same as done count). */
      cleared: done,
      percent,
      run_life_cycle_state,
      run_result_state,
    });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// Get results_json for completed session
// REQ-581 U4: the artifacts a Discover run left for Implement, from the session row. Any failure (older database without the column,
// bad JSON) answers [].
const PENDING_KINDS = ['docs', 'genie_instructions', 'notebook', 'translation'];
async function readPendingArtifacts(req, warehouseId, table, sessionId) {
  try {
    const id = String(sessionId == null ? '' : sessionId).replace(/\D/g, '');
    if (!id) return [];
    const got = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, `SELECT pending_artifacts FROM ${table} WHERE session_id = ${id} LIMIT 1`));
    const raw = got[0] && got[0].pending_artifacts;
    const list = typeof raw === 'string' ? parseExactJson(raw) : raw;
    if (!Array.isArray(list)) return [];
    return list.filter((e) => e && typeof e === 'object' && PENDING_KINDS.includes(e.kind))
      .map((e) => ({ kind: e.kind, use_case_id: e.use_case_id == null || e.use_case_id === '' ? null : String(e.use_case_id) }));
  } catch { return []; }
}
app.get('/api/inspire/results', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id) {
      return res.status(400).json({ error: 'inspire_database and warehouse_id required.' });
    }

    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;

    let sql;
    let pendingRead = null;
    if (session_id) {
      if (await refuseHiddenSession(req, res, session_id)) return;
      sql = `SELECT results_json, completed_on, session_id, generation_path FROM ${table} WHERE session_id = ${session_id} LIMIT 1`;
      pendingRead = readPendingArtifacts(req, warehouse_id, table, session_id);
    } else {
      // Get the latest completed session this person may see (SEC-02 F4): the newest ones are checked in order.
      const latest = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouse_id,
        `SELECT session_id FROM ${table} WHERE results_json IS NOT NULL AND completed_on IS NOT NULL AND COALESCE(LOWER(processing_status), '') NOT IN ('failed', 'cancelled') ORDER BY completed_on DESC LIMIT 20`));
      const visible = await visibleSessionsOf(req, latest);
      if (!visible.length) return res.json({ results: null, found: false, message: 'No completed session found.' });
      sql = `SELECT results_json, completed_on, session_id, generation_path FROM ${table} WHERE session_id = ${String(visible[0].session_id).replace(/\D/g, '')} LIMIT 1`;
    }

    const result = await executeSql(req.dbHost, req.dbToken, warehouse_id, sql);
    const rows = sqlResultToObjects(result);

    if (rows.length === 0) {
      return res.json({ results: null, found: false, message: session_id ? `No run ${session_id} in this go/inspire Database.` : 'No completed session found.' });
    }
    if (!rows[0].completed_on) {
      return res.json({ results: null, found: true, message: 'The run has not completed yet.' });
    }

    const raw = rows[0].results_json;
    let results = parseResultsJson(raw);
    console.log('   📊 results_json type:', typeof raw, '| domains:', Array.isArray(results?.domains) ? results.domains.length : 'N/A', '| has use_cases:', !!results?.use_cases);

    if (results) {
      const cleaned = stripDisclaimerDeep(results);
      results = { ...cleaned, executive_summary: executiveSummaryOf(cleaned) };
    }

    const pending_artifacts = await (pendingRead || readPendingArtifacts(req, warehouse_id, table, rows[0].session_id));
    res.json({
      results,
      found: true,
      session_id: rows[0].session_id,
      completed_on: rows[0].completed_on,
      generation_path: rows[0].generation_path || '',
      pending_artifacts,
    });
  } catch (err) {
    if (isMissingTableError(err)) {
      // No results yet for a fresh workspace: the normal first-run state. The App shows nothing scary.
      return res.json({ results: null, found: false, first_run: true });
    }
    if (isReadDenied(err.message)) return PM_ERROR.sendFailure(res, 403, err.message);
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Business profiles (REQ-364 to REQ-366): named copies of the Start form, shared by everyone on the App.
//  Stored in the App's own database with the App's token, like the launch record. A run started with one is linked to it by session.
// ═══════════════════════════════════════════════════

const PROFILE_NO_DATABASE = 'go/inspire has no database of its own set, so it has no business profiles';
let profileTablesReady = false;

function profileTableNames() {
  const profiles = BP.profilesTable(DEFAULT_INSPIRE_DB);
  const links = BP.linksTable(DEFAULT_INSPIRE_DB);
  return profiles && links && DEFAULT_WAREHOUSE_ID ? { profiles, links } : null;
}

// Both profile tables must exist before any read of them. Checked on each read, so a list never sends a read that Databricks fails.
async function profileTablesPresent(req) {
  const statement = BP.presentTablesStatement(DEFAULT_INSPIRE_DB);
  return BP.profilesPresent(await launchSql(req.dbHost, statement, req.dbToken));
}

async function ensureProfileTables(host, token, names) {
  if (profileTablesReady) return;
  await executeSql(host, token, DEFAULT_WAREHOUSE_ID, BP.createProfileSql(names.profiles));
  await executeSql(host, token, DEFAULT_WAREHOUSE_ID, BP.createLinkSql(names.links));
  profileTablesReady = true;
}

app.get('/api/inspire/profiles', requireToken, async (req, res) => {
  const names = profileTableNames();
  if (!names) return res.status(503).json({ error: PROFILE_NO_DATABASE });
  try {
    if (!(await profileTablesPresent(req))) return res.json({ profiles: [] });
    const rows = await launchSql(req.dbHost, BP.listStatement(names.profiles, req.query.business_name), req.dbToken);
    res.json({ profiles: rows.map(BP.profileSummary) });
  } catch (err) {
    if (isMissingTableError(err)) return res.json({ profiles: [] });
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

app.get('/api/inspire/profiles/:profileId', requireToken, async (req, res) => {
  const names = profileTableNames();
  if (!names) return res.status(503).json({ error: PROFILE_NO_DATABASE });
  const statement = BP.getStatement(names.profiles, req.params.profileId);
  if (!statement) return res.status(400).json({ error: 'profile_id must be a profile id go/inspire gave out' });
  try {
    if (!(await profileTablesPresent(req))) return res.status(404).json({ error: 'That business profile was not found' });
    const [row] = await launchSql(req.dbHost, statement, req.dbToken);
    if (!row) return res.status(404).json({ error: 'That business profile was not found' });
    res.json({ profile: BP.profileDetail(row) });
  } catch (err) {
    if (isMissingTableError(err)) return res.status(404).json({ error: 'That business profile was not found' });
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// Saves a profile under its name. A name that is taken answers 409 unless the save says overwrite, so the page asks first.
app.post('/api/inspire/profiles', requireToken, async (req, res) => {
  const saved = BP.profileToSave(req.body);
  if (saved.error) return res.status(400).json({ error: saved.error });
  const names = profileTableNames();
  if (!names) return res.status(503).json({ error: PROFILE_NO_DATABASE });
  const by = RP.forwardedPerson(req.headers);
  try {
    await ensureProfileTables(req.dbHost, req.dbToken, names);
    const [existing] = await launchSql(req.dbHost, BP.findByNameStatement(names.profiles, saved.name), req.dbToken);
    // SEC-11 (c23): a profile feeds later runs' prompts, so only the person who last updated it, or an App manager, replaces it.
    if (existing && saved.overwrite) {
      const [current] = await launchSql(req.dbHost, BP.getStatement(names.profiles, String(existing.profile_id)), req.dbToken);
      const owner = String((current && current.updated_by) || '').trim().toLowerCase();
      if (!(owner && by && owner === String(by).trim().toLowerCase()) && !(await isManager(req))) {
        return res.status(403).json({ error: `The business profile "${saved.name}" was last updated by someone else. Only that person or an App manager can replace it; save yours under another name.` });
      }
    }
    if (existing && !saved.overwrite) {
      return res.status(409).json({ error: `A business profile named "${saved.name}" already exists. Save it again to replace it.`, exists: true, profile_id: String(existing.profile_id) });
    }
    const profileId = existing ? String(existing.profile_id) : crypto.randomUUID();
    const write = existing ? BP.overwriteStatement : BP.insertStatement;
    const statement = write(names.profiles, { profileId, name: saved.name, businessName: saved.businessName, specJson: saved.specJson, by });
    await executeSql(req.dbHost, req.dbToken, DEFAULT_WAREHOUSE_ID, statement.sql, statement.parameters);
    res.json({ profile: BP.profileSummary({ profile_id: profileId, name: saved.name, business_name: saved.businessName, updated_by: by, updated_at: new Date().toISOString() }) });
  } catch (err) {
    const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    PM_ERROR.sendFailure(res, code, err.message);
  }
});

// The run is already submitted, so a link that fails is a warning on the launch, never a failed launch.
async function linkProfileToRun(req, { profileId, sessionId, inspireDatabase }) {
  const names = profileTableNames();
  if (!names) return 'go/inspire has no database of its own set, so this run is not linked to its business profile';
  try {
    await ensureProfileTables(req.dbHost, req.dbToken, names);
    const [row] = await launchSql(req.dbHost, BP.getStatement(names.profiles, profileId), req.dbToken);
    if (!row) return 'The business profile of this run was not found, so the run is not linked to it';
    const link = BP.linkInsertStatement(names.links, { inspireDatabase, sessionId, profileId, by: RP.forwardedPerson(req.headers) });
    await executeSql(req.dbHost, req.dbToken, DEFAULT_WAREHOUSE_ID, link.sql, link.parameters);
    return '';
  } catch (err) {
    console.warn(`business profile link for session ${sessionId} failed: ${err.message}`);
    return `go/inspire started the run but could not link it to its business profile (${String(err.message).slice(0, 200)})`;
  }
}

async function attachSessionProfiles(req, inspireDatabase, sessions, present = null) {
  const names = profileTableNames();
  const statement = names ? BP.linksOfSessionsStatement(names.links, names.profiles, inspireDatabase, sessions.map((s) => s.session_id)) : null;
  if (!statement) return;
  try {
    if (!(await (present || profileTablesPresent(req)))) return;
    BP.withProfiles(sessions, await launchSql(req.dbHost, statement, req.dbToken));
  } catch (err) {
    if (!isMissingTableError(err)) console.warn(`[sessions] the business profiles of the runs could not be read: ${err.message}`);
  }
}

// List all sessions (for results page - pick which session to view)
// D00-5b / C74-REVIEW-PUT-ONLOAD: what this person may do to a session row (the run-wide save rule: launcher or App manager). The list and the single
// session read answer it alike, so every page that writes with no click (the auto value run) asks the row, never guesses.
async function attachEditRights(req, inspire_database, s, managerMemo = new Map()) {
  const asked = Object.create(req, { query: { value: { inspire_database, session_id: String(s.session_id) } }, body: { value: {} }, managerMemo: { value: managerMemo } });
  s.mayEdit = (await routePolicy.verdictFor('POST /api/inspire/docs/save', asked)).allowed === true;
  s.mayRename = (await routePolicy.verdictFor('POST /api/inspire/usecase-name', asked)).allowed === true; // D-C52-20: the launcher may rename its use cases
}

app.get('/api/inspire/sessions', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id } = req.query;
    const missing = [['inspire_database', inspire_database], ['warehouse_id', warehouse_id]].filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) return res.status(400).json({ error: `Missing query parameter: ${missing.join(' and ')}.` });
    // C38-C08r1-01: opening the runs list is the owner's visit a queued run waits for (RC7W-W2-08), so the queue moves now; the list does not wait for it.
    runPlanApi.ctxOf(req).then((ctx) => runPlanApi.plans.tick(ctx)).catch((err) => console.warn(`run plan tick: ${String(err && err.message).slice(0, 200)}`));

    const parsed = splitInspireDatabase(inspire_database);
    if (!parsed) {
      return res.status(400).json({
        error: INSPIRE_DB_SHAPE,
      });
    }
    const { catalog, schema } = parsed;
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;
    // Omit results_json — payloads can exceed SQL Statement API INLINE (~25MB) limit for LIMIT 20.
    // Full results load per session via GET /api/inspire/results.
    // c128b1 (REQ-1389): the App's ACL (who manages it) is asked by the visibility checks, the pin and the edit rights below; it is read now, beside the session list, and once.
    isManager(req).catch(() => {});
    // REQ-1389 (c178r31): whether the profile tables exist does not depend on the listed runs, so it is asked in the first round and the links wait one round less.
    const profilesPresent = profileTableNames() ? profileTablesPresent(req) : null;
    if (profilesPresent) profilesPresent.catch(() => {});
    const { sessions, truncated } = await sessionListOf(req, warehouse_id, table, sessionListCap(req.query.all === '1'));
    // RC6-SET-01: the use case figures are read while the starting runs and the visibility checks run; attach never rejects.
    const figures = attachSessionUsecaseOverviews(req.dbHost, req.dbToken, warehouse_id, catalog, schema, sessions.slice());
    // The business profiles of the listed runs are read in parallel with the starting runs and the visibility checks.
    const profiles = attachSessionProfiles(req, inspire_database, sessions.slice(), profilesPresent);
    // SEC-01 (W7): sessions the person did not launch and cannot read the scope of are not listed. RC11K-K16-02: the listed runs are checked while the starting runs are read.
    // REQ-1389: the run currencies of the listed runs are read in the same round as the starting runs and the visibility checks (rows are shared, so a hidden run's field is never sent); only the starting runs are read after.
    const listedCurrencies = attachRunCurrencies(req, inspire_database, sessions.slice());
    const [starting, listedShown] = await Promise.all([startingSessions(req, inspire_database, warehouse_id, sessions), visibleSessions(req, warehouse_id, parsed, sessions.slice())]);
    const startingShown = await visibleSessions(req, warehouse_id, parsed, starting);
    sessions.splice(0, sessions.length, ...startingShown, ...listedShown);

    await Promise.all([listedCurrencies, attachRunCurrencies(req, inspire_database, startingShown)]);
    for (const s of sessions) {
      // Reconstruct widget_values from individual columns
      s.widget_values = {
        business: s.business_name || '',
        '00_business_name': s.business_name || '',
        inspire_database: s.inspire_database_name || '',
        operation_mode: s.operation_mode || '',
        generation_path: s.generation_path || '',
      };
      s.completed_percent = parseFloat(s.completed_percent) || 0;
    }

    await Promise.all([figures, profiles, starting.length ? attachSessionProfiles(req, inspire_database, starting, profilesPresent) : null]);

    // D00-5b (RC7W-W2-03, RC7W-W5-06): mayEdit is the answer of the run-wide save rule (launcher or App manager), so a reader's Review page makes no owners-only call.
    const managerMemo = req.managerMemo || (req.managerMemo = new Map()); // the ACL the visibility checks read is not read again
    await Promise.all(sessions.map((s) => attachEditRights(req, inspire_database, s, managerMemo)));

    res.json({ sessions, truncated });
  } catch (err) {
    const msg = err.message || String(err);
    if (isMissingTableError(msg)) {
      // A fresh workspace has no runs yet: that is the normal first-run state, not an error. The App shows its empty state.
      return res.json({ sessions: [], first_run: true });
    }
    // Non-fatal: allow "New experiment" when workspace is unreachable or not yet provisioned
    if (
      msg.includes('Cannot reach Databricks') ||
      msg.includes('fetch failed') ||
      msg.includes('ENOTFOUND') ||
      msg.includes('ECONNREFUSED') ||
      msg.includes('ETIMEDOUT')
    ) {
      console.warn('[sessions] connection failed:', msg);
      return res.json({
        sessions: [],
        connection_error: msg,
        message: 'Could not reach Databricks. You can still start a new experiment.',
      });
    }
    PM_ERROR.sendFailure(res, isTransientSqlFailure(err) ? 503 : PM_ERROR.failureStatus(err), msg);
  }
});

// Delete a session by session_id
app.delete('/api/inspire/session', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id, and session_id required.' });
    }
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) {
      return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    }
    const { catalog, schema } = parsedDb;
    const sessionTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_session\``;
    const stepTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_step\``;

    // Delete from step tracking table first (may not exist)
    try {
      await executeSql(req.dbHost, req.dbToken, warehouse_id,
        `DELETE FROM ${stepTable} WHERE session_id = ${session_id}`);
    } catch { /* step table may not exist */ }

    // Delete from session table
    await executeSql(req.dbHost, req.dbToken, warehouse_id,
      `DELETE FROM ${sessionTable} WHERE session_id = ${session_id}`);

    res.json({ success: true, message: `Session ${session_id} deleted.` });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

const RUN_LOG_TAIL_BYTES = 512 * 1024;

async function readLogTail(host, token, logPath, maxBytes = RUN_LOG_TAIL_BYTES) {
  const apiPath = fsApiPath('files', logPath);
  const head = await dbFetch(host, token, apiPath, { method: 'HEAD' });
  if (!head.ok) return { status: head.status };
  const size = Number(head.headers.get('content-length')) || 0;
  const from = size > maxBytes ? size - maxBytes : 0;
  const resp = await dbFetch(host, token, apiPath, from ? { headers: { Range: `bytes=${from}-` } } : {});
  if (!resp.ok) return { status: resp.status };
  const text = await resp.text();
  const cut = from > 0 && resp.status === 206;
  const tail = cut ? text.slice(text.indexOf('\n') + 1) : text.slice(-maxBytes);
  return { status: 200, size, truncated: from > 0, text: tail };
}

app.get('/api/inspire/log', requireToken, async (req, res) => {
  try {
    const { inspire_database, warehouse_id, session_id } = req.query;
    if (!inspire_database || !warehouse_id || !session_id) {
      return res.status(400).json({ error: 'inspire_database, warehouse_id, and session_id required.' });
    }
    if (invalidSessionId(session_id)) return res.status(400).json({ error: 'session_id must be numeric.' });
    const parsedDb = splitInspireDatabase(inspire_database);
    if (!parsedDb) return res.status(400).json({ error: INSPIRE_DB_SHAPE });
    const { catalog, schema } = parsedDb;
    const rows = await readValueRows(req, warehouse_id,
      `SELECT business_name FROM \`${catalog}\`.\`${schema}\`.\`__inspire_session\` WHERE session_id = ${session_id} LIMIT 1`);
    // REQ-593 C6: the Monitor asks for the log the moment the job is launched, before the job has written its session row: that is starting, not missing.
    if (!rows.length) return res.json({ log_path: '', found: false, starting: true, text: '', truncated: false, size: 0 });
    // run_id reads the build-stage log of one implement run (log_implement_<run_id>.log); without it the session's live log.
    const runId = req.query.run_id === undefined ? '' : String(req.query.run_id);
    if (runId && !/^\d{1,19}$/.test(runId)) return res.status(400).json({ error: 'run_id must be numeric.' });
    const logPath = liveLogPath(`${catalog}.${schema}`, rows[0].business_name, session_id, runId, req.query.plan_id === undefined ? '' : String(req.query.plan_id));
    const got = await readLogTail(req.dbHost, req.dbToken, logPath);
    if (got.status === 404) return res.json({ log_path: logPath, found: false, text: '', truncated: false, size: 0 });
    if (got.status !== 200) {
      return res.status(502).json({ error: `go/inspire could not read the run log at ${logPath} (HTTP ${got.status}).`, log_path: logPath });
    }
    res.json({ log_path: logPath, found: true, text: got.text, truncated: got.truncated, size: got.size });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Workspace status check
// ═══════════════════════════════════════════════════

app.get('/api/workspace/status', rejectUnsafeQueryPath, requireToken, async (req, res) => {
  try {
    const notebookPath = req.query.path.trim();
    const response = await dbFetch(req.dbHost, req.dbToken, `/api/2.0/workspace/get-status?path=${encodeURIComponent(notebookPath)}`);
    if (!response.ok) {
      if (response.status === 404) return res.json({ exists: false });
      const action = 'check the notebook';
      const refusalBody = await response.text();
      logApiBody(action, response.status, refusalBody);
      return PM_ERROR.sendFailure(res, response.status, apiRefusalText(action, response.status, refusalBody));
    }
    const data = await response.json();
    res.json({ exists: true, object_type: data.object_type, path: data.path, language: data.language });
  } catch (err) {
    PM_ERROR.sendFailure(res, 500, err.message);
  }
});

// ═══════════════════════════════════════════════════
//  Static frontend + SPA fallback (must run after all API routes)
// ═══════════════════════════════════════════════════

app.use('/api', (req, res) => res.status(404).json({ error: `go/inspire has no API route ${req.method} ${req.originalUrl.split('?')[0]}.` }));

if (fs.existsSync(STATIC_DIR)) {
  app.use(compressedStatic(STATIC_DIR));
  app.use(express.static(STATIC_DIR, { setHeaders: staticHeaders }));

  // When running as a Databricks App with installer-injected config,
  // inject a script that auto-completes the Setup Wizard so users
  // don't need to manually enter a PAT (the app proxy provides auth).
  const indexHtmlRaw = fs.readFileSync(path.join(STATIC_DIR, 'index.html'), 'utf8');
  const AUTO_SETUP = process.env.INSPIRE_AUTO_SETUP === 'true';
  const autoSetupSnippet = `<script>
(function(){
  if(localStorage.getItem('db_setup_complete'))return;
  fetch('/api/defaults').then(function(r){return r.json()}).then(function(d){
    if(!d.isDatabricksApp&&!d.autoSetup)return;
    fetch('/api/health').then(function(r){return r.json()}).then(function(h){
      if(!h.hasUserToken&&!h.hasPlatformAuth&&!d.autoSetup)return;
      if(d.databricksHost)localStorage.setItem('db_databricks_host',d.databricksHost);
      if(d.warehouseId)localStorage.setItem('db_warehouse_id',d.warehouseId);
      if(d.inspireDatabase)localStorage.setItem('db_inspire_database',d.inspireDatabase);
      // Auto-publish notebook in background
      fetch('/api/notebook').then(function(r){return r.json()}).then(function(nb){
        if(nb.path)localStorage.setItem('db_notebook_path',nb.path);
      }).catch(function(){});
      if(d.databricksHost&&d.warehouseId&&d.inspireDatabase){
        localStorage.setItem('db_setup_complete','1');
        localStorage.setItem('db_auth_mode','pat');
        location.reload();
      }
    });
  });
})();
</script>`;
  const isDatabricksAppEnv =
    AUTO_SETUP ||
    (!!DATABRICKS_HOST && hasDatabricksPlatformAuth() && process.env.NODE_ENV === 'production');
  const indexHtml = isDatabricksAppEnv
    ? indexHtmlRaw.replace('</head>', autoSetupSnippet + '</head>')
    : indexHtmlRaw;

  app.get('{*path}', (req, res) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': CACHE_REVALIDATE }).type('html').send(indexHtml);
  });
}

// ═══════════════════════════════════════════════════
//  Start server
// ═══════════════════════════════════════════════════

// ── Start server ──
// Pre-warm SP token BEFORE listening so the first request already has a valid token.
const PORT = process.env.PORT || 8080;

module.exports = { app, registeredRoutes: routePolicyRoutes.registered, getToken, triggerInspireNotebookJob, tokenFor, appOwnToken, selfCheckModelAccess, appWriteTokenOf, sessionHidden, forgetSessionChecks: () => { sessionAllowed.clear(); sessionScopes.clear(); SHARED_LISTS.clear(); launchBoard.clear(); runChecks.clear(); } };

if (require.main === module) (async () => {
  redactCrashes();
  // Pre-warm SP OAuth token before accepting any requests
  if (SP_CLIENT_ID && SP_CLIENT_SECRET && !SERVICE_TOKEN) {
    await refreshSpToken();
  }
  await loadInspireTagCloud(DATABRICKS_HOST);

  hostedRun.installLifecycle();
  runPlanApi.startTimer();
  const server = app.listen(PORT, (err) => {
    if (err) {
      console.error(`Inspire AI cannot listen on port ${PORT}: ${err.message}`);
      process.exit(1);
    }
    const hasNotebook = fs.existsSync(BUNDLED_NOTEBOOK_PATH);
    const servingStatic = fs.existsSync(STATIC_DIR);
    console.log(`\n🚀 Inspire AI running on http://localhost:${server.address().port}`);
    console.log(`   Databricks Host: ${DATABRICKS_HOST || '⚠️  Not configured'}`);
    console.log(`   Auth:            ${spTokenCache ? '✅ SP OAuth token ready' : SERVICE_TOKEN ? '✅ Static token' : '⚠️  No token (user auth required)'}`);
    console.log(`   SP Credentials:  ${SP_CLIENT_ID ? '✅ Set' : '⚠️  Not configured'}`);
    console.log(`   Notebook:        ${hasNotebook ? '✅ Found' : '❌ Not found'}`);
    console.log(`   Frontend:        ${servingStatic ? '✅ ' + STATIC_DIR : '(dev proxy mode)'}`);
    console.log(`   Warehouse:       ${DEFAULT_WAREHOUSE_ID || '⚠️  Not configured'}`);
    console.log(`   Database:        ${DEFAULT_INSPIRE_DB || '⚠️  Not configured'}`);
    console.log(`   Cloud:           ${inspireTagCloud() || '⚠️  unknown (job tag values capped at 63)'}\n`);
    selfCheckModelAccess().catch((err) => console.warn(`model access self-check: ${err.message || err}`));
  });
  // RC7W-W1b-04 / W8-04: the proxy in front reuses connections past Node's 5 s default; a socket closed first made the next call a 502/504.
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
})();
