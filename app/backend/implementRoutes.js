const { isMissingObjectError, isMissingTableError } = require('./lib/inspireFeedback');
const LB = require('./lib/launchBoard');
const VALUE_DISCLAIMER = require('./lib/valueDisclaimer.json');
const { INSPIRE_DB_SHAPE, USE_CASE_ID_SHAPE, noSessionText, stepsStatement } = require('./lib/sqlInputs');
const I = require('./lib/inspireImplement');
const RL = require('./lib/relationships');
const { createGenieJobGuard } = require('./lib/genieJobGuard');
const { invokeChatModel, invokeWithEffort, appChatModels } = require('./lib/modelAccess');
const { mapLimit } = require('./lib/mapLimit');
const { within } = require('./lib/answerWithin');
const { calculateValue } = require('../frontend/src/lib/valueFormula.js');

// REQ-323: how many history rows are enriched at once.
const HISTORY_ROW_CONCURRENCY = 50;
const { runWithQueryTags, lookupWithRetry } = require('./lib/sqlStatements');
const { genieNotebookJobName, latestGenieNotebookRun } = require('./lib/genieNotebookJob');
const C = require('./lib/implementControl');
const LE = require('./lib/lakebaseEnforce');
const { appShellCatalog, bundledBuildStamp, lakebaseCatalogOf } = require('./lib/appShell');
const { heldOn } = require('./lib/spCatalogs');
const { moneyStatements, moneyView, moneyWithheld } = require('./lib/implementMoney');
const FB = require('./lib/appFeedback');
const { eitherIdFound, eitherIdRows, savedIdOf } = require('./lib/useCaseLookup');
const { sameUseCaseId, storedForms } = require('../shared/useCaseId.mjs');
const { specVibeAsks } = require('../frontend/src/lib/vibeLimits.js');
const { chosenTableScopes } = require('../frontend/src/lib/tableScope.js');
const { HOSTED_NO_TOKEN } = require('./lib/hostedRun');
const { ownServicePrincipalId } = require('./lib/inspireSpGrants');
const { inspireJobEnvironmentChange, inspireJobEnvironmentWarning, inspireJobTestTagChange, inspireJobTestTagWarning, parseTableScopeText, withChosenTableScope, previewScopesOf } = require('./lib/inspireJobParams');
const R = require('./lib/reviewFigures');
const { createCapabilityCheck } = require('./lib/capabilityCheck');
const A = require('./lib/useCaseAlerts');
const P = require('./lib/requestPerson');
const RP = require('./lib/routePolicy');
const { createLabelProgress } = require('./lib/labelProgress');
const U = require('./lib/ucReads');
const G = require('../frontend/src/lib/tableName.js');
const GR = require('./lib/groupingRule');
const GP = require('./lib/groupingProfile');
const FX = require('./lib/fxRates');
const JC = require('./lib/jobCurrency');
const MD = require('./lib/moneyDescribe');
const { TAGS_UNREAD_NOTE, personalColumn } = require('../frontend/src/lib/personalColumns.js');
const {
  clearedText, emptyScopeWarningOf, nextAppName, ownSchemaClashNote, readinessScope, removeTable, skippedAsksText, withoutSkippedAsks,
} = require('../frontend/src/lib/implementWizard.js');
const { canonicalDiscoveryType } = require('../frontend/src/lib/discoveryType.js');
const { runWithRequestDeadline } = require('./lib/sqlStatements');
const { createPreflightProbes, PREFLIGHT_BUDGET_MS, CONTEXT_FEATURES_BUDGET_MS, UNKNOWN } = require('./lib/preflightProbe');
const { createRequestReads } = require('./lib/requestReads');
const { fsApiPath } = require('./lib/workspacePaths');
const { int64Id, isInt64Id, requireInt64Id, jsonWithInt64Ids } = require('./lib/int64Id');
const { parseExactJson } = require('./lib/exactJson');
const DT = require('./lib/docTranslate');
const { jsonObjectsIn } = require('./lib/modelJson');
// C28: the shared ES module of the infographic pick (also imported by the browser), loaded on first use.
let infographicPickModule = null;
const infographicPick = () => { infographicPickModule = infographicPickModule || import('./lib/infographicPick.mjs'); return infographicPickModule; };
const { grantJobViewer, rememberViewer } = require('./lib/jobViewer');
const PM = require('./lib/permissions');
const UA = require('./lib/useCaseAssets');
const L = require('./lib/launchLedger');
const PM_ERROR = require('./lib/permissionError');
const { SCOPE_REFUSED } = require('./lib/apiRefusal');
const GC = require('./lib/genieCodeCheck');
const SA = require('./lib/sourceAccess');
const D = require('./lib/buildDiagnostics');
const MV = require('./lib/metricViews');
const DM = require('./lib/dataManagement');
const { joinSentences } = require('./lib/sentences');
const AR = require('./lib/accessRequest');
const VY = require('./lib/valueYearly');
const VE = require('./lib/valueEstimate');
const VDC = require('./lib/valueDriversCalc');
const VA = require('./lib/valueAnswers');
const VR = require('./lib/valueReview');
const DF = require('./lib/dataFocus');
const VCP = require('./lib/valueCasePlan');
const ML = require('./lib/marketplaceListings');
const { shape2Yearly } = require('./lib/valueShape2');
const VS = require('./lib/valueScope');
const IV = require('./lib/inspireValue');
const { docFileProblem } = require('./lib/docFiles');
const { raceLaunchCheck } = require('./lib/launchDeadline');

function sendError(res, err) {
  return PM_ERROR.sendFailure(res, PM_ERROR.failureStatus(err), (err && err.message) || String(err), err && err.details, err && err.denial);
}

function q(req, key) {
  const v = req.query[key] ?? req.body?.[key];
  return v == null ? '' : String(v).trim();
}

// A similar-table row from system.information_schema, as the catalog.schema.table name the picker shows.
const SWAP_SEARCH_LIMIT_MS = 15000;
const candidateOf = (r) => `${r.table_catalog}.${r.table_schema}.${r.table_name}`;

function principalsOf(req) {
  const raw = q(req, 'principals');
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw I.badRequest('principals must be a JSON list of principal names');
  }
  if (!Array.isArray(parsed)) throw I.badRequest('principals must be a JSON list of principal names');
  return parsed.map((p) => String(p == null ? '' : p).trim()).filter(Boolean).slice(0, 100);
}

function sessionIdOf(req) {
  const sid = int64Id(q(req, 'session_id'));
  if (!sid) {
    const err = new Error('session_id must be a numeric go/inspire session id.');
    err.statusCode = 400;
    throw err;
  }
  return sid;
}

function warehouseOf(req) {
  const warehouseId = q(req, 'warehouse_id');
  if (!warehouseId) {
    const err = new Error('warehouse_id is required.');
    err.statusCode = 400;
    throw err;
  }
  return warehouseId;
}

function dbOf(req, splitInspireDatabase) {
  const inspire_database = q(req, 'inspire_database');
  const parsed = splitInspireDatabase(inspire_database);
  if (!parsed) {
    const err = new Error(inspire_database ? INSPIRE_DB_SHAPE : I.IMPLEMENT_NOT_AVAILABLE);
    err.statusCode = 400;
    throw err;
  }
  return { inspire_database: inspire_database.trim(), ...parsed };
}

async function rowsOf(executeSql, sqlResultToObjects, host, token, warehouseId, statement) {
  const result = await executeSql(host, token, warehouseId, statement.sql, statement.parameters);
  return sqlResultToObjects(result);
}

const FREE_APP_NAME_TRIES = 5;
const LAKEBASE_ENFORCE_TABLES = 50;

async function freeAppName(dbFetch, host, token, taken) {
  let name = taken;
  for (let i = 0; i < FREE_APP_NAME_TRIES; i += 1) {
    name = nextAppName(name);
    const found = await jsonOf(dbFetch, host, token, `/api/2.0/apps/${encodeURIComponent(name)}`);
    if (found.status === 404) return name;
    if (!found.ok) return '';
  }
  return '';
}

async function jsonOf(dbFetch, host, token, path, opts = {}) {
  const resp = await dbFetch(host, token, path, opts);
  const text = await resp.text();
  let data = {};
  if (text) {
    try { data = parseExactJson(text); } catch { data = { raw: text }; }
  }
  return { ok: resp.ok, status: resp.status, data };
}

function registerImplementRoutes(app, deps) {
  const preflightBudgetMs = deps.preflightBudgetMs || PREFLIGHT_BUDGET_MS;
  const historySoftMs = deps.preflightHistoryMs || 2400;
  const contextFeaturesBudgetMs = deps.contextFeaturesBudgetMs || CONTEXT_FEATURES_BUDGET_MS;
  // REQ-354 follow-up: one delete per Uninstall all run's own build job, per running App (see I.settleUninstallRunJob).
  const uninstallJobCache = new Map();
  const {
    requireToken: requireIdentity,
    executeSql,
    sqlResultToObjects,
    dbFetch: workspaceFetch,
    fetchInspireSessionWidgetRow,
    notebookParamsFromSessionForGenerateRun,
    triggerInspireNotebookJob,
    splitInspireDatabase,
    databricksJobRunUrl,
    ensureTableColumns,
    hostedRun = null,
    buildStamp = bundledBuildStamp,
    runDefaults = () => ({}),
    isManager = async () => false,
    onValueSaved = () => {},
    appToken = async () => '',
    labelProgress = createLabelProgress(),
    appId = '',
    genieCodeCheck = GC.createGenieCodeCheck(),
    appBaseUrl = (req) => I.inspireBaseUrl(process.env.DATABRICKS_APP_URL)
      || I.inspireBaseUrl(String(req.headers['x-forwarded-host'] || '').split(',')[0]),
  } = deps;
  const requestReads = createRequestReads(workspaceFetch);
  const dbFetch = requestReads.fetch;

  const sqlRows = (host, token, warehouseId, statement) =>
    rowsOf(executeSql, sqlResultToObjects, host, token, warehouseId, statement);

  // SEC-02 (F4, REQ-518): the one session check is deps.sessionHidden(req, sessionId): null when the person may see the session, else the refusal
  // (request 'person'). A deps without it, or a check that throws, hides the session (fail closed). Every route that names a session passes it
  // before it reads anything (requireToken below); cross-session lists keep only deps.visibleSessions.
  const HIDDEN_SESSION = { status: 403, request: 'person', permissions: [], unreadable: [] };
  // REQ-1533 (SEC-08): the value planning POSTs read only the table the person picked, as the person, so the session check asks for that table in place of
  // every table of the run's scope: a workspace person who did not launch the run and can read the picked table is not refused 403 for the rest of the scope.
  const PICKED_TABLE_ROUTES = new Set(['/api/inspire/value/estimate', '/api/inspire/value/case-plan', '/api/inspire/value/scope', '/api/inspire/value/filter']);
  const pickedTablesOf = (req) => {
    const table = req.method === 'POST' && PICKED_TABLE_ROUTES.has(req.path) ? String(req.body?.table || '').trim() : '';
    return table ? { tables: [table], withinScope: true } : undefined;
  };
  async function sessionRefusal(req, sid) {
    if (typeof deps.sessionHidden !== 'function') return HIDDEN_SESSION;
    return deps.sessionHidden(req, sid, pickedTablesOf(req)); // a failed read throws: requireToken answers it as an error, not a refusal
  }
  async function visibleOf(req, sessions) {
    if (typeof deps.visibleSessions !== 'function') return [];
    try {
      return await deps.visibleSessions(req, sessions);
    } catch {
      return [];
    }
  }
  const visibleIds = async (req, ids) => new Set((await visibleOf(req, [...new Set(ids.map(String))].filter(Boolean).map((id) => ({ session_id: id }))))
    .map((s) => String(s.session_id)));
  // SEC-07 (c23): the database and warehouse a route reads or writes with the App's identity are the App's own (runDefaults) unless the caller is an
  // App manager. What a non-manager named in the query or body is replaced, so every route below (tracking reads, answers, docs, runs) shares one
  // target. A deps without isManager, or a check that throws, pins everyone (fail closed).
  async function pinTarget(req) {
    const named = runDefaults() || {};
    const pin = { inspire_database: String(named.inspireDatabase || ''), warehouse_id: String(named.warehouseId || '') };
    const holds = (o) => Object.entries(pin).every(([k, v]) => String(o[k] ?? '') === v);
    const bodyObject = req.body && typeof req.body === 'object' && !Array.isArray(req.body);
    if (pin.inspire_database && pin.warehouse_id && holds(req.query || {}) && (!bodyObject || holds(req.body))) return;
    let manager = false;
    try {
      manager = Boolean(await isManager(req));
    } catch {
      manager = false;
    }
    if (manager) return;
    // Express 5 builds req.query on every read, so the pinned copy is set as an own property.
    Object.defineProperty(req, 'query', { value: { ...(req.query || {}), ...pin }, writable: true, configurable: true, enumerable: true });
    if (bodyObject) Object.assign(req.body, pin);
  }
  const requireToken = (req, res, next) => requireIdentity(req, res, async (err) => {
    if (err) return next(err);
    try {
      await pinTarget(req);
    } catch (pinErr) {
      return next(pinErr);
    }
    const sid = int64Id(q(req, 'session_id'));
    if (!sid) return next();
    let hidden;
    try {
      hidden = await sessionRefusal(req, sid);
    } catch (readErr) {
      return next(readErr);
    }
    if (!hidden) return next();
    return PM_ERROR.sendFailure(res, 403, PM_ERROR.sessionRefusalText(hidden), { request: 'person', permissions: hidden.permissions || [], unreadable: hidden.unreadable || [] });
  });
  const liveCache = C.createLiveCache();
  const missingControlLogs = new Map();
  const fetchJsonFor = (req) => (path) => jsonOf(dbFetch, req.dbHost, req.dbToken, path);

  const readMeFor = (req) => (token) => jsonOf(dbFetch, req.dbHost, token, P.SCIM_ME_PATH);
  const { accessRowsOf, appIdentity, appReads, appTokenOf, copySamples, grantSourceAccess, runPersonGrants, sourceAccess, warmListings } = SA.createSourceAccess({ executeSql, sqlResultToObjects, dbFetch, appToken });

  async function loadTokenPrincipal(req) {
    const got = await readMeFor(req)(req.dbToken);
    return got.ok ? got.data : {};
  }

  const personOf = (req) => P.requestPerson(req, readMeFor(req));
  const nextVersionOf = (history) => Math.max(0, ...history.map((r) => Number(r.spec_version) || 0)) + 1;
  // SEC-02: on a person route req.dbToken is the person's own token, so a SOURCE table read goes with it (appReadToken); a tracking read of an
  // __inspire_* table, a model call or an App-owned object goes with appTokenOf(req) (Design item 2).
  function appReadToken(req) {
    const token = req.dbToken;
    if (token) return token;
    const { error, ...details } = RP.noPersonTokenBody(req.policyKey);
    throw Object.assign(I.badRequest(error, 401), { details });
  }

  // A metric view is not a table: a route that reads a picked table's rows refuses it first, with one plain line.
  // A failed type lookup does not block the read; the read then reports its own error.
  // A metric view is not a table; with unknownType, neither is a table whose type cannot be read (fail closed). Each is refused by
  // name before any read, from the one type lookup (tableTypeOf). Several tables are checked in order.
  async function refuseTableTypes(req, warehouseId, tables, { unknownType = false } = {}) {
    const named = (tables || []).map((t) => String(t || '').trim()).filter(Boolean);
    if (!named.length) return;
    const token = appReadToken(req);
    const looked = await Promise.all(named.map((t) => tableTypeOf(req, () => token, warehouseId, t)));
    named.forEach((table, i) => {
      const { type, transient, denied, gone } = looked[i];
      // A refusal from Unity Catalog is the person's answer: it reaches the route as the Permission Required payload (REQ-313).
      if (denied) throw denied;
      if (MV.isMetricViewType(type)) throw tableRefusal(MV.metricViewRefusal(table));
      if (!unknownType || type) return;
      if (gone) throw tableRefusal(I.unreadableTableError(table).message);
      // A transient lookup failure is not a verdict on the table: it is retryable, never shown as not usable.
      throw transient ? tableRetryable(table) : tableRefusal(MV.unknownTypeRefusal(table));
    });
  }

  // A refusal is a 400 the caller must surface as-is: a route that catches read errors to keep going never swallows it.
  function tableRefusal(message) {
    return Object.assign(new Error(message), { statusCode: 400, refusal: true });
  }

  function tableRetryable(table) {
    return Object.assign(new Error(MV.typeCheckBusyRefusal(table)), { statusCode: 503, refusal: true });
  }

  async function refuseMetricView(req, warehouseId, table, { unknownType = false } = {}) {
    await refuseTableTypes(req, warehouseId, [table], { unknownType });
  }

  // The type of one table from information_schema: { type } when it reads (null when the table names no type), and on a failure
  // { type: null, transient } where transient says a retry can change it. A transient failure is retried once (lookupWithRetry).
  const grantDenial = (error) => (PM_ERROR.accessDenied(error) && !SCOPE_REFUSED.test(String((error && error.message) || error)) ? error : null);

  async function tableTypeOf(req, tokenOf, warehouseId, table) {
    const got = await lookupWithRetry(() => sqlRows(req.dbHost, tokenOf(), warehouseId, I.tableTypeStatement(table)));
    if (got.error) return { type: null, transient: got.transient, denied: grantDenial(got.error), gone: isMissingObjectError(got.error) };
    const rows = got.value;
    if (rows.length) return { type: String(rows[0].table_type || '') || null, transient: false };
    // REQ-314: information_schema lists only what the person can see, so a table they may not read comes back as no row, not as an error.
    // Make the read the person would make: a refusal is their answer (the Permission Required payload), anything else stays "type unknown".
    const probed = await lookupWithRetry(() => sqlRows(req.dbHost, tokenOf(), warehouseId, I.tableProbeStatement(table)));
    return { type: null, transient: false, denied: probed.error ? grantDenial(probed.error) : null };
  }


  // The App's service principal as the build names it: its display name, else its application id.
  const builderLabelOf = I.builderLabel;

  async function loadBuilderPrincipal(req) {
    const got = await readMeFor(req)(await appTokenOf(req));
    return got.ok ? got.data : {};
  }

  async function readColumnTags(req, token, warehouseId, tables) {
    const asked = GP.tagsStatement(tables);
    if (!asked) return { tags: {}, error: '' };
    try {
      return { tags: GP.columnTagsOf(await sqlRows(req.dbHost, token, warehouseId, asked)), error: '' };
    } catch (err) {
      console.warn(`implement: the column tags of ${tables.join(', ')} could not be read, so only column names are checked for personal data: ${err.message}`);
      return { tags: {}, error: err.message || String(err) };
    }
  }

  async function implementColumnsOf(host, token, warehouseId, table) {
    return I.describedColumnNames(await sqlRows(host, token, warehouseId, { sql: `DESCRIBE TABLE ${table}`, parameters: null }));
  }

  async function ensureImplementTable(host, token, warehouseId, table) {
    await executeSql(host, token, warehouseId, I.implementTableCreateSql(table));
    const missing = I.implementMissingColumns(await implementColumnsOf(host, token, warehouseId, table));
    if (missing.length) await ensureTableColumns(host, token, warehouseId, table, missing);
  }

  async function describedRows(host, token, warehouseId, table, statementFor) {
    try {
      try {
        return await sqlRows(host, token, warehouseId, statementFor(null));
      } catch (err) {
        if (!I.isMissingColumnError(err)) throw err;
        return await sqlRows(host, token, warehouseId, statementFor(await implementColumnsOf(host, token, warehouseId, table)));
      }
    } catch (err) {
      if (isMissingTableError(err)) return null;
      throw err;
    }
  }

  async function implementRows(host, token, warehouseId, table, statementFor) {
    return ((await describedRows(host, token, warehouseId, table, statementFor)) || []).map(I.parseImplementRow);
  }

  async function loadHistory(host, token, warehouseId, catalog, schema, sid, useCaseId, lean = false) {
    const table = I.implementTableName(catalog, schema);
    // REQ-569: one use case is read by the asked id, then by its other form when the session saved that one.
    if (!useCaseId) return implementRows(host, token, warehouseId, table, (existing) => I.implementHistoryStatement(table, sid, null, existing, lean));
    const forms = storedForms(useCaseId);
    const rows = await implementRows(host, token, warehouseId, table, (existing) => I.implementHistoryStatement(table, sid, forms.length > 1 ? forms : forms[0], existing));
    const asked = rows.filter((row) => String(row.use_case_id) === forms[0]);
    return asked.length ? asked : rows;
  }

  // The build record is the App's own tracking table, so it is read as the App, as the Build page's status and history read it. The
  // Check runs on load for every person: a person who cannot read that table gets a plain reason, never a 500 (REQ-267).
  async function appRecordOf(req, warehouseId, catalog, schema, sid, useCaseId) {
    try {
      return await loadHistory(req.dbHost, await appTokenOf(req), warehouseId, catalog, schema, sid, useCaseId);
    } catch (err) {
      if (!I.isReadDenied(err && err.message)) throw err;
      throw I.badRequest('go/inspire cannot read the build record of this use case, so it cannot tell what the App still needs. '
        + 'Ask your workspace admin to give the go/inspire App SELECT on its tracking table, then click Try again.', 403);
    }
  }

  async function loadMergeTargets(req, warehouseId, catalog, schema, sid, useCaseId, only = null) {
    const table = I.implementTableName(catalog, schema);
    const [rows, hubRows] = await Promise.all([
      implementRows(req.dbHost, req.dbToken, warehouseId, table, (existing) => I.implementRegistryStatement(table, existing)),
      implementRows(req.dbHost, req.dbToken, warehouseId, table, (existing) => I.implementHubStatement(catalog, schema, sid, existing)),
    ]);
    // SEC-02 (F4): what a build can join lists the other sessions' use cases; only the sessions the person may see are offered.
    const seen = await visibleIds(req, [...rows, ...hubRows].map((r) => int64Id(r.session_id)).filter((id) => id && String(id) !== String(sid)));
    const mine = (r) => String(int64Id(r.session_id)) === String(sid) || seen.has(String(int64Id(r.session_id)));
    const registry = I.mergeRegistry(rows.filter(mine), { sessionId: sid, useCaseId, only });
    registry.app = I.withHubEntries(registry.app, hubRows.filter(mine), { sessionId: sid, useCaseId, only });
    const targets = {};
    await Promise.all(I.IMPLEMENT_MERGE_OUTPUTS.map(async (name) => {
      const got = await Promise.all(registry[name].map((entry) => jsonOf(dbFetch, req.dbHost, req.dbToken, I.mergeTargetPath(name, entry.id))));
      const held = name === 'app' ? await Promise.all(got.map((app) => appSettingsOf(req, app))) : [];
      targets[name] = registry[name].map((entry, i) => I.mergeTarget(name, entry, got[i], req.dbHost, held[i], process.env.DATABRICKS_CLIENT_ID || process.env.SP_CLIENT_ID || '')).filter(Boolean);
    }));
    return targets;
  }

  async function appSettingsOf(req, app) {
    const file = I.appSettingsPath(app);
    if (!file) return null;
    const read = await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/workspace/export?path=${encodeURIComponent(file)}&direct_download=true`)
      .catch(() => null);
    return read && read.ok ? read.data : null;
  }

  // The name the Genie regeneration job tags with: the user's name for the use case, else its own. Empty when unreadable, so no name is invented.
  async function regenUseCaseName(req, warehouseId, catalog, schema, sid, useCaseId) {
    try {
      const row = await loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      return String((row && (row.user_use_case_name || row.use_case)) || '').trim();
    } catch {
      return '';
    }
  }

  async function loadUseCase(host, token, warehouseId, catalog, schema, sid, useCaseId) {
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
    const rows = await sqlRows(host, token, warehouseId, I.useCaseRowStatement(table, sid, useCaseId));
    return rows[0] || null;
  }

  // The tables a build-context grant may name. With a spec (the Launch wizard's, before any build), the spec is validated by the same
  // path plan and submit use, and its own tables and Data Filters count. Without one, the latest saved build's spec does. Either way
  // the use case's saved involved tables are the base, so an injected table is refused.
  async function requireBuildSources(req, warehouseId, tables, asked = null) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const sid = sessionIdOf(req);
    const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
    if (asked && !sameUseCaseId(asked.use_case_id, useCaseId)) throw I.badRequest(`the spec is for use case ${asked.use_case_id || '(none)'}, not ${useCaseId}`, 400);
    // The saved involved tables and the build record are the App's own tracking tables: read as the App (REQ-268 sweep, as REQ-267).
    const appToken = await appTokenOf(req);
    const involved = await useCasesTables(req, warehouseId, catalog, schema, sid, [useCaseId], appToken).catch((err) => {
      if (!I.isReadDenied(err && err.message)) throw err;
      throw Object.assign(I.badRequest(`go/inspire cannot read its saved use cases of this session, so it cannot name the source tables to grant. Ask your workspace admin to give the go/inspire App SELECT on \`${catalog}\`.\`${schema}\`.\`__inspire_usecases\`, then click Try again.`, 403), { details: { named_securable: true } });
    });
    if (!involved.length) throw I.badRequest(`go/inspire has no source tables saved for use case ${useCaseId}, so it grants none.`, 409);
    let spec = asked;
    if (!spec) {
      const history = await loadHistory(req.dbHost, appToken, warehouseId, catalog, schema, sid, useCaseId);
      const latest = [...(history || [])].sort((a, b) => (Number(b.spec_version) || 0) - (Number(a.spec_version) || 0))[0];
      spec = (latest && latest.spec_json) || {};
    }
    const filtered = Array.isArray(spec.data && spec.data.filters) ? spec.data.filters.map((f) => String((f && f.table) || '').trim()).filter(Boolean) : [];
    const allowed = I.uniqueTables([...involved, ...I.sourceTables(spec, I.uniqueTables([...involved, ...filtered]))]);
    const outside = tables.filter((t) => !allowed.some((a) => a.toLowerCase() === t.toLowerCase()));
    if (outside.length) throw I.badRequest(`these tables are not source tables of use case ${useCaseId}, so go/inspire grants none of them: ${outside.join(', ')}`, 400);
  }

  async function useCasesTables(req, warehouseId, catalog, schema, sid, useCaseIds, token = req.dbToken) {
    const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
    const rows = await sqlRows(req.dbHost, token, warehouseId, I.useCaseTablesStatement(table, sid, useCaseIds));
    return I.uniqueTables(rows.flatMap((row) => I.useCaseTables(row)));
  }

  async function loadSession(host, token, warehouseId, catalog, schema, sid) {
    const session = await fetchInspireSessionWidgetRow(host, token, warehouseId, catalog, schema, sid);
    if (!session) {
      const err = new Error(noSessionText(sid));
      err.statusCode = 404;
      throw err;
    }
    return session;
  }

  async function loadGenieCode(req) {
    try {
      return await genieCodeCheck(req.dbHost, req.dbToken, (path, opts) => jsonOf(dbFetch, req.dbHost, req.dbToken, path, opts));
    } catch (err) {
      console.warn(`implement: the Databricks AI check did not finish, so it does not block the build: ${err.message}`);
      return GC.verdictOf({ route: '', refused: [], waiting: [{ why: err.message }], listed: {} });
    }
  }

  // REQ-800: each probe is bounded by the caller's budget; one that does not answer counts as available (the build checks again) and is named unknown.
  async function loadFeatures(req, probe = (_name, run) => run()) {
    const rest = (name, path) => probe(name, () => jsonOf(dbFetch, req.dbHost, req.dbToken, path));
    const [apps, spaces, alerts, genieCode] = await Promise.all([
      rest('apps', '/api/2.0/apps?page_size=1'),
      rest('genie_spaces', '/api/2.0/genie/spaces?page_size=1'),
      rest('alerts', '/api/2.0/alerts?page_size=1'),
      probe('genie_code', () => loadGenieCode(req)),
    ]);
    const pending = { ok: true, status: 0 };
    const [appsNow, spacesNow, alertsNow] = [apps, spaces, alerts].map((r) => (r === UNKNOWN ? pending : r));
    const appsUnchecked = !appsNow.ok && appsNow.status >= 500;
    return {
      apps: appsNow.ok || appsUnchecked,
      genie_spaces: spacesNow.ok,
      alerts: alertsNow.ok,
      genie_code: genieCode === UNKNOWN ? GC.verdictOf({ route: '', refused: [], waiting: [{ why: 'the check did not answer in time' }], listed: {} }) : genieCode,
    };
  }

  // REQ-596: what the App and the builder may create for the kinds chosen, read with GET probes and the App's token (cached 10 minutes).
  const capabilityCheck = createCapabilityCheck();
  async function loadCapabilities(req, kinds) {
    const token = await appTokenOf(req);
    const get = (path) => jsonOf(dbFetch, req.dbHost, token, path).catch(() => ({ ok: false, status: 0, data: {} }));
    return capabilityCheck({ host: req.dbHost, get, builderId: String(process.env.INSPIRE_BUILDER_SP_ID || '').trim(), warehouseId: q(req, 'warehouse_id'), kinds });
  }

  async function requireGenieCode(req) {
    const verdict = await loadGenieCode(req);
    if (verdict.available !== false) return;
    throw Object.assign(new Error(verdict.reason), { statusCode: 409, details: { genie_code: verdict } });
  }

  // The build step runs as the builder SP: only its identity is probed, and an SP that cannot be read is "could not check" (ok null).
  async function appWarehouseCheck(req, warehouseId, warehouseName, forApp = false) {
    const [permissions, principal, warehouse] = await Promise.all([
      jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/permissions/sql/warehouses/${encodeURIComponent(warehouseId)}`),
      loadBuilderPrincipal(req),
      warehouseName ? null : jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/sql/warehouses/${encodeURIComponent(warehouseId)}`),
    ]);
    const identities = [principal.userName, principal.applicationId, ...(principal.emails || []).map((e) => e && e.value)];
    const groups = (principal.groups || []).map((g) => g && (g.display || g.value));
    const members = {};
    const via = permissions && permissions.ok ? I.grantingGroups(permissions.data, ['CAN_MANAGE', 'IS_OWNER']) : [];
    await Promise.all(via.map(async (g) => {
      const got = await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/preview/scim/v2/Groups?attributes=displayName,members&filter=${encodeURIComponent(`displayName eq "${g.replace(/"/g, '')}"`)}`).catch(() => null);
      const found = got && got.ok && Array.isArray(got.data && got.data.Resources) ? got.data.Resources[0] : null;
      members[g] = found ? (found.members || []).map((m) => m && m.display) : null;
    }));
    const name = warehouseName || (warehouse && warehouse.ok && warehouse.data.name) || warehouseId;
    return I.warehouseManageCheck(permissions, identities, groups, name, forApp, members);
  }

  async function loadResultTableHolder(req, warehouseId, catalog, schema, table) {
    const rows = await sqlRows(req.dbHost, req.dbToken, warehouseId, I.resultTableHolderStatement(I.implementTableName(catalog, schema), table))
      .catch((err) => { if (isMissingTableError(err)) return []; throw err; });
    return rows[0] || null;
  }

  async function movedResultTable(req, warehouseId, useCaseId, table, history = null) {
    const { inspire_database, catalog, schema } = dbOf(req, splitInspireDatabase);
    if (!I.sameTable(table, I.sharedDefaultResultTable(inspire_database, useCaseId))) return null;
    const sid = sessionIdOf(req);
    const rows = (await history) || await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
    if (!I.carriesSharedDefault(table, rows, inspire_database, useCaseId)) return null;
    const holder = await loadResultTableHolder(req, warehouseId, catalog, schema, table);
    return I.resultTableMove(table, holder, { inspireDatabase: inspire_database, sessionId: sid, useCaseId, history: rows });
  }

  async function checkOutput(req, warehouseId, table, useCaseId, options = {}) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    if (I.resultTableNameError(table)) throw I.badRequest(I.resultTableNameError(table));
    const asked = q(req, 'model_name');
    if (asked && I.resultTableNameError(asked, 'model_name')) throw I.badRequest(I.resultTableNameError(asked, 'model_name'));
    const modelName = asked || I.defaultModelName(table);
    const elsewhere = !I.sameSchema(modelName, table);
    const sid = sessionIdOf(req);
    const read = (asked) => sqlRows(req.dbHost, req.dbToken, warehouseId, asked);
    // REQ-418: whether the person can grant the App access is read with their own sign-in (the grant authority); the App reads the rest.
    // SEC-02 (AT5b, REQ-518): with no person sign-in nothing stands in for it, so no grant rows are read and the offer is copy-only (fail closed).
    const person = P.forwardedTokenOf(req);
    // REQ-1260: the person's access rows need nothing from the App's, so they are read in the same round and used only when the App has gaps.
    const personRows = person ? accessRowsOf(req, person, warehouseId, table) : null;
    const createsRead = I.tableParts(table).schema.toLowerCase().startsWith('_inspire_') ? createsUseCaseSchema(req, warehouseId, table, useCaseId) : null;
    if (createsRead) createsRead.catch(() => {});
    // REQ-1260: the builder name and the warehouse checks need nothing from the access rows, so they ride the same round.
    const [rows, useCase, modelRows, holder, builderPrincipal, warehouse, ownRead] = await Promise.all([
      I.readOutputAccess(read, table),
      options.useCase || loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId),
      elsewhere ? I.readOutputAccess(read, modelName) : null,
      loadResultTableHolder(req, warehouseId, catalog, schema, table),
      loadBuilderPrincipal(req),
      appWarehouseCheck(req, warehouseId, typeof options.warehouseName === 'string' ? options.warehouseName : ''),
      options.appWarehouse && options.appWarehouse !== warehouseId ? appWarehouseCheck(req, options.appWarehouse, '', true) : null,
    ]);
    const warehouseName = await options.warehouseName;
    // REQ-418: every build runs as the App's service principal, so the App is the builder of the result table.
    const builder = true;
    const createsSchema = I.schemaNotCreated(rows) ? await (createsRead || createsUseCaseSchema(req, warehouseId, table, useCaseId)) : false;
    const builderName = builderLabelOf(builderPrincipal);
    const access = I.outputAccess(rows, table, { builder, createsSchema, identity: builderName });
    const model = I.trainsModel(useCase)
      ? I.modelAccess(elsewhere ? modelRows : rows, modelName, { builder, createsSchema: !elsewhere && createsSchema, identity: builderName }) : null;
    const own = Boolean(options.appWarehouse) && options.appWarehouse !== warehouseId;
    const appWarehouse = own ? ownRead : warehouse;
    const warnings = [...I.shareWarnings(table, rows, options.principals, { createsSchema }),
      ...I.shareWarehouseWarnings(warehouse, options.principals, options.viewed, warehouseName)];
    if (warnings.length) access.grant = { ...access.grant, warn: joinSentences(...warnings) };
    access.app = I.appAccessCheck(access.app, own ? null : warehouse);
    const appGaps = I.accessPlan(table, rows, '', { createsSchema }).gaps;
    if (appGaps.length && builder) {
      const offer = I.newAppsAccessOffer(table, person ? await personRows : [], appGaps);
      if (offer) access.app = { ...access.app, offer };
    }
    access.app_warehouse = appWarehouse;
    // A new table is shown as a warning (visible, never blocking): the First run creates it, so the person sees the verdict.
    let safety = access.exists ? { ok: true, detail: `${access.table} holds only this use case's rows` } : { ok: true, warn: true, detail: `${access.table} is new; the First run creates it` };
    const held = I.resultTableHolderProblem(table, holder, sid, useCaseId);
    if (held) safety = { ok: false, detail: held };
    else if (access.exists && access.write.ok) {
      const countRead = sqlRows(req.dbHost, req.dbToken, warehouseId, I.otherUseCaseRowsStatement(table, useCaseId));
      countRead.catch(() => {});
      const columns = await I.readPickedTable(table, () => sqlRows(req.dbHost, req.dbToken, warehouseId, I.columnsStatement(table)));
      let problem = I.resultTableProblem(access.table, columns, 0);
      if (!problem && columns.length) {
        const counted = await countRead;
        problem = I.resultTableProblem(access.table, columns, counted[0] && counted[0].others);
      }
      if (problem) safety = { ok: false, detail: problem };
      else if (!columns.length) {
        safety = { ok: true, detail: `${access.table} exists but its columns could not be read, so go/inspire could not check whose rows it holds` };
      }
    }
    return { ...access, safety, ...(model ? { model } : {}), ok: access.write.ok && safety.ok && (!model || model.ok) };
  }

  // REQ-478, REQ-456: a result table the identity Inspire builds as cannot write, or cannot open to the new App, moves to the
  // Inspire-managed default (the schema the installer made it own) when that one passes, so the build never stops on a permission.
  async function checkManagedOutput(req, warehouseId, table, useCaseId, needsApp, options = {}, from = table) {
    const output = await checkOutput(req, warehouseId, table, useCaseId, options);
    if (output.write.ok && (!needsApp || output.app.ok)) return { output, moved: null };
    const { inspire_database } = dbOf(req, splitInspireDatabase);
    const managed = I.defaultResultTable(inspire_database, useCaseId, sessionIdOf(req));
    if (!managed || I.sameSchema(managed, table)) return { output, moved: null };
    const there = await checkOutput(req, warehouseId, managed, useCaseId, options);
    if (!there.ok || !there.app.ok) return { output, moved: null };
    return { output: there, moved: I.managedResultMove(from, managed) };
  }

  const PREFLIGHT_RECHECK = 'Build still runs, and the build checks this again.';

  /**
   * Route 1: set generate_genie_code_instruction = 'Yes' for selected UC ids, then submit
   * notebook job with 15_operation = Match Use Cases and 14_session_id = session.
   */

  // REQ-409: the token of a control call. A build's run and an installed job are read or cancelled with the installed-run rule; any other
  // asset keeps the person's token.
  async function controlTokenOf(req, ctx, asset, id) {
    if (asset === 'build') return req.dbToken;
    if (asset === 'job') return req.dbToken;
    return req.dbToken;
  }

  // The session's Genie notebook run: the job named for the session, read with the App's service principal (REQ-418).
  async function latestGenieRunOf(req, sessionId) {
    return latestGenieNotebookRun((path) => jsonOf(dbFetch, req.dbHost, req.dbToken, path), sessionId);
  }

  async function handleInspireGenerateGenie(req, res) {
    try {
      const {
        inspire_database,
        warehouse_id,
        session_id,
        use_case_ids: useCaseIdsRaw,
        cluster_id,
        notebook_path,
      } = req.body || {};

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
      if (use_case_ids.length === 0) {
        return res.status(400).json({ error: 'use_case_ids must be a non-empty array of use case id strings.' });
      }
      if (use_case_ids.length > 50) {
        return res.status(400).json({ error: 'At most 50 use cases per Generate request.' });
      }

      const safeIds = use_case_ids.filter((id) => /^[a-zA-Z0-9_.\-]+$/.test(id));
      if (safeIds.length !== use_case_ids.length) {
        return res.status(400).json({
          error: USE_CASE_ID_SHAPE,
        });
      }

      const parsedDb = splitInspireDatabase(inspire_database);
      if (!parsedDb) {
        return res.status(400).json({ error: INSPIRE_DB_SHAPE });
      }
      const { catalog, schema } = parsedDb;

      const session = await fetchInspireSessionWidgetRow(
        req.dbHost,
        req.dbToken,
        warehouse_id,
        catalog,
        schema,
        sidStr,
      );
      if (!session) {
        return res.status(404).json({ error: noSessionText(sidStr) });
      }

      const refused = await U.runReadRefusal(dbFetch, req, { tables: await useCasesTables(req, warehouse_id, catalog, schema, sidStr, safeIds) });
      if (refused) return PM_ERROR.sendFailure(res, refused.status, refused.message, { unreadable: refused.unreadable, request: refused.request, permissions: refused.permissions });

      // REQ-578: the Databricks AI notebook is the Implement output "notebook": one Implement version per use case, built by the Implement job.
      const person = await personOf(req);
      const started = [];
      for (const useCaseId of safeIds) {
        const history = await loadHistory(req.dbHost, req.dbToken, warehouse_id, catalog, schema, sidStr, useCaseId);
        const live = history[0];
        if (live && I.IMPLEMENT_ACTIVE_STATUSES.includes(live.status) && /^\d{1,19}$/.test(String(live.implement_run_id || '')) && !(await stalledOf(req, live))) {
          started.push({ use_case_id: useCaseId, spec_version: live.spec_version, run_id: String(live.implement_run_id), job_run_url: null, joined: true });
          continue;
        }
        const plan = I.planNotebookOnly(history, await stalledOf(req, history[0]));
        const spec = I.validateImplementSpec({
          use_case_id: useCaseId,
          use_case_name: await regenUseCaseName(req, warehouse_id, catalog, schema, sidStr, useCaseId),
          outputs: { [I.IMPLEMENT_NOTEBOOK]: true },
        }).spec;
        const useCase = await loadUseCase(req.dbHost, req.dbToken, warehouse_id, catalog, schema, sidStr, useCaseId);
        started.push(await startVersion(req, {
          sid: sidStr, warehouseId: warehouse_id, inspire_database, catalog, schema, spec, useCaseId, useCase, session, plan, person, rebuildAsIs: true,
        }));
      }
      console.log(`   Genie notebook: session=${sidStr}, use cases=${safeIds.length}, run_id=${started[0].run_id}`);
      res.json({
        ...started[0],
        session_id: sidStr,
        flagged_use_case_ids: safeIds,
        runs: started.map((one) => ({ use_case_id: one.use_case_id, spec_version: one.spec_version, run_id: one.run_id })),
      });
    } catch (err) {
      const code = err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500;
      PM_ERROR.sendFailure(res, code, err.message);
    }
  }

  // C67-START-SYNC-ROUTES: starting the build waits on the workspace, so both routes answer on the launch board (202, then the launch id).
  const genieAnswered = LB.answered('generate-genie', handleInspireGenerateGenie);
  app.post('/api/inspire/generate-genie', requireToken, genieAnswered);
  app.post('/api/inspire/generate_genie', requireToken, genieAnswered);

  app.use('/api/inspire/implement', (req, res, next) => runWithQueryTags({
    dbx_inspire_ai_usecase_id: q(req, 'use_case_id'),
    dbx_inspire_ai_session_id: q(req, 'session_id'),
    dbx_inspire_ai_app_name: q(req, 'app_name'),
    dbx_inspire_ai_asset: q(req, 'asset'),
  }, next));

  app.get('/api/inspire/implement/context', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const sessionP = loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid);
      const useCaseP = loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      const historyP = loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      const personP = personOf(req);
      const featuresP = loadFeatures(req, createPreflightProbes(contextFeaturesBudgetMs).probe);
      const wholeCatalogsP = sessionP.then((one) => wholeCatalogsFrom(one, sid), () => []);
      const ownSchemaP = Promise.all([sessionP, historyP]).then(([one, rows]) => (rows[0] ? null
        : useCaseSchemaOf(req, warehouseId, `${catalog}.${schema}`, sid, useCaseId, one.business_name)));
      const goneAssetsP = historyP.then((rows) => goneMergeAssets(req, I.liveCarriedAssets(rows)));
      const verdictP = Promise.all([useCaseP, historyP, ownSchemaP, wholeCatalogsP]).then(([found, rows, own, wholeCatalogs]) => {
        if (!found) return null;
        const first = rows[0] || null;
        const current = q(req, 'data') ? { ...first, spec_json: { ...first?.spec_json, data: parseExactJson(q(req, 'data')) } } : first;
        return sourceVerdict(req, warehouseId, found, current, q(req, 'result_table') || own?.table || '', { wholeCatalogs });
      });
      const [session, useCase, history, person, features, ownSchema, goneAssets, wholeCatalogs, verdict] = await Promise.all([
        sessionP, useCaseP, historyP, personP, featuresP, ownSchemaP, goneAssetsP, wholeCatalogsP, verdictP,
      ]);
      if (!useCase) return res.status(404).json({ error: `No use case ${useCaseId} in this session.` });
      const latest = history[0] || null;
      const widgets = I.implementWidgets(history, useCase.genie_instruction || useCase.generate_genie_code_instruction || '');
      const assets = I.liveCarriedAssets(history);
      const { missing, app_unreadable: appUnreadable, policied } = verdict;
      const family = I.executionFamily(useCase.code_structure_mandate);
      res.json({
        session_id: sid,
        use_case: useCase,
        discovery_type: canonicalDiscoveryType(session.discovery_type),
        table_scope: parseTableScopeText(session.table_scope).scopes,
        business_name: session.business_name || '',
        generation_path: session.generation_path || '',
        me: person,
        history,
        latest,
        assets,
        gone_assets: goneAssets,
        family,
        trains_model: I.trainsModel(useCase),
        evidence: I.parseEvidence(useCase.data_evidence),
        features,
        widgets: widgets.widgets,
        widget_source: widgets.source,
        widget_groups: I.groupWidgets(widgets.widgets),
        inspire_database: `${catalog}.${schema}`,
        missing_tables: missing,
        // REQ-418: the source tables with a row filter or column mask; only these show the per-user identity choice in the build wizard.
        app_policy_tables: policied,
        app_unreadable: displayOffer(appUnreadable, wholeCatalogs),
        own_schema: ownSchema,
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  async function useCaseSchemaRows(req, warehouseId, catalog, schemas, readToken = req.dbToken) {
    const person = readToken;
    if (!person) return { rows: null, unchecked: '' };
    try {
      return { rows: await sqlRows(req.dbHost, person, warehouseId, I.useCaseSchemaStatement(catalog, schemas)), unchecked: '' };
    } catch (err) {
      return { rows: null, unchecked: String((err && err.message) || err).slice(0, 200) };
    }
  }

  async function createsUseCaseSchema(req, warehouseId, table, useCaseId) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const sid = sessionIdOf(req);
    const asked = I.tableParts(table);
    const schemaRead = String(asked.schema || '').toLowerCase().startsWith('_inspire_') ? useCaseSchemaRows(req, warehouseId, catalog, [asked.schema]) : null;
    const session = await loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid);
    const own = I.useCaseOwnSchemas(`${catalog}.${schema}`, useCaseId, sid, session.business_name);
    if (!own.includes(`${asked.catalog}.${asked.schema}`.toLowerCase())) return false;
    const { rows } = await (schemaRead || useCaseSchemaRows(req, warehouseId, catalog, [asked.schema]));
    return Boolean(rows) && I.useCaseSchemaFacts(rows).canCreate;
  }

  async function useCaseSchemaOf(req, warehouseId, inspireDatabase, sid, useCaseId, businessName) {
    let names;
    try {
      names = I.useCaseSchemaCandidates(inspireDatabase, useCaseId, sid, businessName);
    } catch {
      return null;
    }
    if (!names[0]) return null;
    const { rows, unchecked } = await useCaseSchemaRows(req, warehouseId, I.tableParts(names[0]).catalog, names.map((t) => I.tableParts(t).schema));
    return I.useCaseSchemaPlace({ inspireDatabase, useCaseId, sessionId: sid, businessName, rows, unchecked });
  }

  app.get('/api/inspire/implement/history', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = q(req, 'use_case_id');
      const history = await loadHistory(
        req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId ? I.validateUseCaseId(useCaseId) : null, !useCaseId,
      );
      const versionsByUc = {};
      for (const row of history) (versionsByUc[row.use_case_id] || (versionsByUc[row.use_case_id] = [])).push(row);
      const latest = Object.values(versionsByUc).map((rows) => {
        const live = I.liveBuiltRow(rows);
        return Object.assign(rows[0], { live_version: live ? live.spec_version : null, live_spec_json: live ? live.spec_json : null, live_app_url: live ? live.app_url || null : null });
      });
      // REQ-323: the Jobs API reads run at most HISTORY_ROW_CONCURRENCY at a time; the run summary is one warehouse statement for all rows.
      const stops = sessionStopsReader(req);
      const deferred = [];
      const [notebook] = await Promise.all([
        latestGenieRunOf(req, sid).then((run) => ({ run, error: '' }), (err) => ({ run: null, error: GC.plainWhy(err.message) })),
        mapLimit(latest, HISTORY_ROW_CONCURRENCY, async (row) => { row.stalled = await stalledOf(req, row, stops, deferred); }),
        latestRunsOf(req, warehouseId, latest, (id) => versionsByUc[id]),
      ]);
      await recordEndedRuns(req, deferred);
      res.json({ history, latest, notebook_run: notebook.run, notebook_run_error: notebook.error });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/portfolio', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const parsed = splitInspireDatabase(q(req, 'inspire_database'));
      if (!parsed) throw I.badRequest(INSPIRE_DB_SHAPE);
      const at = (name) => `\`${parsed.catalog}\`.\`${parsed.schema}\`.\`${name}\``;
      const [session, useCases, implement] = R.PORTFOLIO_TABLES.map(at);
      const read = (table, statementFor) => describedRows(req.dbHost, req.dbToken, warehouseId, table, statementFor);
      // SEC-02 (F4): every figure counts only the sessions the person may see. The sessions are listed first, then each statement reads
      // its table through a filter on the visible session ids, so the totals and the per-run figures leave the hidden runs out.
      const listOf = deps.sessionListOf || ((_req, _wh, table, cap, run) => R.loadSessionList(run, table, cap));
      const everyRun = await listOf(req, warehouseId, session, R.PORTFOLIO_RUN_CAP, (statement) => sqlRows(req.dbHost, req.dbToken, warehouseId, statement))
        .catch((err) => { if (isMissingTableError(err)) return { sessions: [] }; throw err; });
      const seen = await visibleIds(req, everyRun.sessions.map((r) => int64Id(r.session_id)).filter(Boolean));
      const only = (table) => `(SELECT * FROM ${table} WHERE CAST(session_id AS STRING) IN (${[...seen].map((id) => `'${id}'`).join(', ') || "''"}))`;
      const [runs, useCaseRows, mvpRows] = await Promise.all([
        read(session, () => R.portfolioSessionStatement(only(session))),
        read(useCases, (existing) => R.portfolioUseCaseStatement(only(useCases), existing)),
        read(implement, (existing) => R.portfolioImplementStatement(only(implement), existing)),
      ]);
      const missing = R.PORTFOLIO_TABLES.filter((_, i) => [runs, useCaseRows, mvpRows][i] === null);
      res.set('Cache-Control', 'no-store').json(R.portfolioView({ runs: runs && runs[0], useCases: useCaseRows, mvps: mvpRows, missing }));
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/app-look', requireToken, (_req, res) => {
    const catalog = appShellCatalog();
    if (!catalog.ok) return PM_ERROR.sendFailure(res, 503, catalog.error);
    return res.json(catalog);
  });

  app.get('/api/inspire/implement/lakebase', requireToken, async (req, res) => {
    const catalog = appShellCatalog();
    if (!catalog.ok) return PM_ERROR.sendFailure(res, 503, catalog.error);
    let got;
    try {
      got = await fetchJsonFor(req)(C.LAKEBASE_PROBE_PATH);
    } catch (err) {
      got = { ok: false, status: 0, data: { message: err.message } };
    }
    const tables = String(q(req, 'tables') || '').split(',').map((t) => t.trim()).filter((t) => /^[^`.\s]+\.[^`.\s]+\.[^`.\s]+$/.test(t));
    const enforce = await LE.tablesEnforcement(tables.slice(0, LAKEBASE_ENFORCE_TABLES), fetchJsonFor(req));
    const refused = Object.values(enforce).find((e) => e.denied);
    if (refused) return PM_ERROR.sendFailure(res, 403, `User does not have SELECT on Table '${refused.table}'.`);
    let probe;
    // catalog_check=1: the only real caller, the Review offer in ImplementWizard.jsx, always sends it. Without it the route answers from the
    // Lakebase API alone, as before RC6-C-04, so the plain API check (and its route test of one Databricks call) is unchanged.
    if (got.ok && q(req, 'catalog_check')) {
      // RC6-C-04b: startVersion launches the build job as the Inspire builder once INSPIRE_BUILDER_SP_ID is set (REQ-593), else as the App's service
      // principal, and the notebook creates IMPLEMENT_LAKEBASE_CATALOG as that identity, so it is the one probed. The App holds no token of the
      // builder, so the builder's groups and privileges are read about it with the App's token.
      const token = await appTokenOf(req);
      const builder = String(process.env.INSPIRE_BUILDER_SP_ID || '').trim();
      const me = !token ? { id: '', groups: [] } : builder ? await builderIdentity(req, token, builder) : await appIdentity(req, token);
      const who = me.id;
      const get = (path) => jsonOf(dbFetch, req.dbHost, token, path);
      probe = await C.lakebaseCatalogProbe({
        name: lakebaseCatalogOf(),
        who,
        groups: me.groups,
        get,
        held: async (metastoreId) => heldOn(dbFetch, req.dbHost, token, metastoreId, who, 'metastore'),
      }).catch((err) => ({ name: lakebaseCatalogOf(), who, exists: null, canCreate: null, detail: err.message }));
    }
    return res.json({ ...C.lakebaseOffer(got, catalog.backends, probe), enforce });
  });

  app.get('/api/inspire/implement/merge-targets', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const targets = await loadMergeTargets(req, warehouseId, catalog, schema, sid, useCaseId);
      const sessions = I.scopeSessions(I.hubsFirst(targets.app));
      const scope = sessions.length
        ? await sqlRows(req.dbHost, req.dbToken, warehouseId, I.useCaseScopeStatement(catalog, schema, sessions))
          .catch((err) => { if (isMissingTableError(err) || I.isMissingColumnError(err)) return []; throw err; })
        : [];
      res.json({ targets: { ...targets, app: I.withUseCaseScope(targets.app, scope) }, cap: I.IMPLEMENT_MERGE_TARGET_CAP });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/columns', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const table = q(req, 'table');
      await refuseMetricView(req, warehouseId, table, { unknownType: true });
      const statement = I.columnsStatement(table);
      const token = appReadToken(req);
      const [rows, read, keyRows] = await I.readPickedTable(table, () => Promise.all([sqlRows(req.dbHost, token, warehouseId, statement),
        readColumnTags(req, token, warehouseId, [table]), sqlRows(req.dbHost, token, warehouseId, I.primaryKeysStatement(table))]));
      if (!rows.length) throw I.unreadableTableError(table);
      const prefix = String(table).replace(/`/g, '').toLowerCase();
      const columns = rows.map((c) => {
        const tags = read.tags[`${prefix}.${String(c.column_name).toLowerCase()}`] || {};
        return { ...c, tags, personal: personalColumn(c.column_name, tags) };
      });
      res.json({ table, columns, primary_keys: keyRows.map((r) => String(r.column_name)), tags_read: !read.error, ...(read.error ? { tags_note: TAGS_UNREAD_NOTE } : {}) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-584: the suggested joins across every pair of the picked tables, by name and declared key; the label rows of the Inspire database
  // (when it names them and they read) skip dev and technical tables and make reference tables targets only. No labels read is no labels.
  async function relationshipsAcross(req, res, warehouseId) {
    const scope = RL.pickedTablesOf(req.body.tables);
    const token = appReadToken(req);
    const chunks = RL.scopeChunks(scope);
    const catalogs = [...new Set(chunks.map((c) => c.catalog))];
    const labelStatement = RL.tableLabelsStatement(req.body.inspire_database, catalogs);
    const budget = Number(req.body.budget_ms) > 0 ? Number(req.body.budget_ms) : 45000; // one HTTP request: the Apps proxy cuts it at about 60 s
    const late = new Set();
    // REQ-602: the Links wait counts its reads (3 per catalog chunk, and the labels read) at GET /api/inspire/labels/progress for the request's progress_id.
    const [catalogRows, keyRows, declaredRows, labelRows] = await labelProgress.track(req.body.progress_id, RP.forwardedPerson(req.headers || {}), (onProgress) => {
      const total = chunks.length * 3 + (labelStatement ? 1 : 0);
      let done = 0;
      onProgress({ done, total });
      // RC7W-W1b-02: a read still running at the time budget is left to finish unused; its tables come back as `pending` and the answer is partial.
      const per = (statement) => Promise.all(chunks.map((c, i) => within(I.readPickedTable(c.names[0], () => sqlRows(req.dbHost, token, warehouseId, statement(c.catalog, c.names))), budget).catch((err) => {
        if (err.message !== 'budget') throw err;
        late.add(i);
        return [];
      }).finally(() => { done += 1; onProgress({ done, total }); })));
      // REQ-791: the labels read runs with the others and is counted, so the bar never reads N of N while it is still waiting; no labels read is no labels.
      const labelRows = labelStatement ? within(sqlRows(req.dbHost, token, warehouseId, labelStatement), budget).catch(() => []).finally(() => { done += 1; onProgress({ done, total }); }) : [];
      return Promise.all([per(RL.scopeColumnsStatement), per(RL.scopeKeysStatement), per(RL.scopeDeclaredStatement), labelRows]);
    });
    const wanted = new Set(scope.map((t) => t.toLowerCase())); // the reads filter by schema; keep the picked tables only
    const named = (rows, i) => rows.filter((r) => r.table_schema).map((r) => ({ ...r, table: `${chunks[i].catalog}.${r.table_schema}.${r.table_name}` })).filter((r) => wanted.has(r.table.toLowerCase()));
    const columns = catalogRows.flatMap(named);
    const keys = keyRows.flatMap(named);
    const declared = declaredRows.flatMap(named);
    const labels = labelStatement ? RL.labelsOfRows(labelRows, scope) : {};
    const seen = new Set(columns.map((c) => c.table.toLowerCase()));
    const pending = scope.filter((t) => chunks.some((c, i) => late.has(i) && c.names.includes(t)));
    res.json({ ...RL.relationshipsAcross({ columns, keys, declared, labels }), labels, metric_views: [], unreadable: scope.filter((t) => !seen.has(t.toLowerCase()) && !pending.includes(t)),
      ...(late.size ? { partial: true, pending, partial_note: `Stopped at the time budget (${Math.round(budget / 1000)} s). ${pending.length} tables are not read yet; ask again with them.` } : {}) }); // RC3-W2b-05: tables whose columns the App cannot read
  }

  // The relationships of one picked table (REQ-362, REQ-370): its declared keys in both directions, and the name matches across the
  // picked scope (one information_schema.columns query per catalog of the scope). A metric view is named back and read no further.
  app.post('/api/relationships', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      // REQ-584: with no `table`, the answer is the joins across every pair of `tables` (the wizard's suggested joins).
      if (req.body?.table == null && Array.isArray(req.body?.tables)) return await relationshipsAcross(req, res, warehouseId);
      const table = RL.pickedTableOf(req.body?.table);
      const scope = RL.pickedTablesOf(req.body?.tables || []);
      if (!scope.some((t) => t.toLowerCase() === table.toLowerCase())) scope.push(table);
      const token = appReadToken(req);
      const looked = await tableTypeOf(req, () => token, warehouseId, table);
      if (MV.isMetricViewType(looked.type)) return res.json({ tables: {}, suggestions: [], metric_views: [table] });
      const chunks = RL.scopeChunks(scope);
      const reads = await I.readPickedTable(table, () => Promise.all([
        Promise.all(chunks.map((c) => I.readPickedTable(c.names[0], () => sqlRows(req.dbHost, token, warehouseId, RL.scopeColumnsStatement(c.catalog, c.names))))),
        Promise.all(chunks.map((c) => I.readPickedTable(c.names[0], () => sqlRows(req.dbHost, token, warehouseId, RL.scopeKeysStatement(c.catalog, c.names))))),
        sqlRows(req.dbHost, token, warehouseId, RL.declaredKeysStatement(table)),
        sqlRows(req.dbHost, token, warehouseId, RL.declaredIntoStatement(table)),
      ]));
      const [catalogRows, keyRows, declared, into] = reads;
      const wanted = new Set(scope.map((t) => t.toLowerCase())); // the reads filter by schema; keep the picked tables only
      const rowsOf = (all) => all.flatMap((rows, i) => rows.filter((r) => r.table_schema).map((r) => ({
        table: `${chunks[i].catalog}.${r.table_schema}.${r.table_name}`, column_name: r.column_name,
      }))).filter((r) => wanted.has(r.table.toLowerCase()));
      const columns = rowsOf(catalogRows);
      const keys = rowsOf(keyRows);
      if (!columns.some((c) => c.table.toLowerCase() === table.toLowerCase())) throw I.unreadableTableError(table);
      // The other table of a link the dialog is making: its columns are sent first, so the answer can always pair them.
      const focus = Array.isArray(req.body?.focus) ? RL.pickedTablesOf(req.body.focus) : [];
      res.json({ ...RL.relationshipsOfTable(table, { columns, keys, declared, into, focus }), metric_views: [] });
    } catch (err) {
      sendError(res, err);
    }
  });

  // The Data Management column search (REQ-370): one information_schema.columns query per catalog of the picked scope, metric views
  // left out, at most COLUMN_SEARCH_LIMIT hits. An empty search reads nothing.
  app.post('/api/data-management/columns', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const q = DM.queryOf(req.body?.q);
      if (!q) return res.json({ hits: [], total: 0, shown: 0, limit: DM.COLUMN_SEARCH_LIMIT });
      const token = appReadToken(req);
      const statements = DM.columnSearchStatements(req.body?.scope || {}, q);
      const missing = [];
      const parts = await Promise.all(statements.map(async ({ catalog, picks, statement }) => ({
        catalog, rows: await sqlRows(req.dbHost, token, warehouseId, statement).catch((err) => {
          if (!DM.catalogGone(err)) throw err;
          missing.push(DM.goneCatalogLine(catalog, picks));
          return [];
        }),
      })));
      if (missing.length && missing.length === statements.length) return res.status(404).json({ error: missing.join(' ') });
      const { hits, total } = DM.mergeColumnHits(parts);
      res.json({ hits, total, shown: hits.length, limit: DM.COLUMN_SEARCH_LIMIT, ...(missing.length ? { missing } : {}) });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/inspire/implement/swaps', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const table = q(req, 'table');
      const required = Array.isArray(req.body?.required_columns) ? req.body.required_columns : [];
      const copyOnly = q(req, 'part') === 'copy';
      const statement = copyOnly ? I.copySwapStatement(table) : I.tableSwapStatement(table, required);
      const token = req.dbToken;
      if (!token) return res.json({ table, swaps: [], why: I.IMPLEMENT_SWAPS_NO_SIGN_IN });
      const search = (async () => {
        const candidates = await sqlRows(req.dbHost, token, warehouseId, statement);
        // A metric view is never a swap: its type is read per candidate and a view is dropped before the probe. A candidate
        // whose type cannot be read is not offered (fail closed): it is listed as not usable, with the plain reason.
        const looked = await Promise.all(candidates.map((r) => tableTypeOf(req, () => token, warehouseId, candidateOf(r))));
        const rows = candidates.filter((_r, i) => looked[i].type && !MV.isMetricViewType(looked[i].type));
        const unusable = copyOnly ? [] : candidates.filter((_r, i) => !looked[i].type && !looked[i].transient)
          .map((r) => ({ table: candidateOf(r), reason: MV.UNUSABLE_REASON }));
        // A type check the workspace could not answer twice is neither a swap nor unusable: it is listed busy, to check again.
        const busy = copyOnly ? [] : candidates.filter((_r, i) => !looked[i].type && looked[i].transient)
          .map((r) => ({ table: candidateOf(r), reason: MV.TYPE_CHECK_BUSY_REASON }));
        const readable = await Promise.all(rows.map((r) => sqlRows(req.dbHost, token, warehouseId, I.tableProbeStatement(candidateOf(r)))
          .then(() => true, () => false)));
        const copies = I.builtInSampleTable(table);
        const swaps = rows.filter((_r, i) => readable[i]).map((r) => {
          const matched = Number(r.matched) || 0;
          const total = Number(r.total) || 0;
          const copy = copies && Boolean(Number(r.owned)) && total > 0 && matched === total;
          return { table: candidateOf(r), matched, total, copy };
        });
        return { swaps: copyOnly ? swaps.filter((s) => s.copy) : swaps, unusable, busy };
      })();
      const timer = new Promise((resolve) => { setTimeout(() => resolve(null), SWAP_SEARCH_LIMIT_MS).unref(); });
      const found = await Promise.race([search, timer]);
      if (found === null) return res.json({ table, swaps: [], why: I.IMPLEMENT_SWAPS_TOO_SLOW });
      const swaps = found.swaps;
      return res.json({ table, swaps: [...swaps.filter((s) => s.copy), ...swaps.filter((s) => !s.copy)],
        ...(found.unusable.length ? { unusable: found.unusable } : {}), ...(found.busy.length ? { busy: found.busy } : {}), why: '' });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/table-lookup', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const table = q(req, 'table');
      const source = q(req, 'source');
      const token = appReadToken(req);
      const { type, transient, denied } = await tableTypeOf(req, () => token, warehouseId, table);
      if (denied) throw denied;
      if (MV.isMetricViewType(type)) {
        return res.json({ table, readable: false, reason: MV.metricViewRefusal(table) });
      }
      // A busy type check is a retryable 503 with the plain line, never "not usable".
      if (!type && transient) return res.status(503).json({ error: MV.typeCheckBusyRefusal(table) });
      if (!type) return res.json({ table, readable: false, reason: MV.unknownTypeRefusal(table) });
      try {
        await sqlRows(req.dbHost, token, warehouseId, I.tableProbeStatement(table));
      } catch (err) {
        // REQ-418 / SEC-02: the probe runs with appReadToken(req): the person's own token on a person route, the App's only when no person token came.
        // So a refusal blames whoever the probe ran as; it never blames the App for the person's missing grant.
        const reason = I.tableAccessReason(table, err && err.message) || 'go/inspire cannot read this table';
        return res.json({ table, readable: false, reason: U.tableLookupRefusal(table, reason, req.dbTokenKind === P.PERSON_TOKEN) });
      }
      const [row] = await sqlRows(req.dbHost, token, warehouseId, I.tableMatchStatement(source, table));
      return res.json({ table, readable: true, matched: Number(row?.matched) || 0, total: Number(row?.total) || 0 });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/tables', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const [history, person] = await Promise.all([loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId), personOf(req)]);
      const before = I.previousBuilt(history);
      const nextVersion = nextVersionOf(history);
      if (!before) return res.json({ editable: false, why: I.IMPLEMENT_SETTINGS_NOT_BUILT, built_version: null, next_version: nextVersion });
      const refused = I.implementSettingsOwnerRefusal(before, person.username);
      return res.json({ editable: !refused, why: refused ? refused.message : '', built_version: before.spec_version, next_version: nextVersion });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/inspire/implement/table-change', requireToken, async (req, res) => {
    try {
      const { sid, warehouseId, catalog, schema, history, asked } = await askedSpec(req);
      const useCaseId = I.validateUseCaseId(asked.use_case_id);
      const [useCase, person] = await Promise.all([loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId), personOf(req)]);
      if (!useCase) throw I.badRequest(`No use case ${useCaseId} in this session.`, 404);
      const before = I.previousBuilt(history);
      if (!before) throw I.badRequest(I.IMPLEMENT_SETTINGS_NOT_BUILT, 409);
      const refused = I.implementSettingsOwnerRefusal(before, person.username);
      if (refused) throw I.badRequest(refused.message, refused.status);
      const { previous, change } = await tableChangeOf(req, warehouseId, history, asked, useCase);
      const nextVersion = nextVersionOf(history);
      return res.json({ ...change, ...I.implementTableChangeText(previous.data, asked.data, change, nextVersion), next_version: nextVersion });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/values', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const table = q(req, 'table');
      await refuseMetricView(req, warehouseId, table, { unknownType: true });
      const statement = I.columnValuesStatement(table, q(req, 'column'), q(req, 'limit') || 200);
      const rows = await sqlRows(req.dbHost, appReadToken(req), warehouseId, statement);
      res.json({ values: rows.map((r) => r.value).filter((v) => v != null && v !== '') });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/inspire/implement/readiness', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const table = q(req, 'table');
      await refuseMetricView(req, warehouseId, table, { unknownType: true });
      const window = req.body?.window || {};
      // A forecast (family E) is measured in periods, so its date column is counted too; the wizard's refusal reads period_count.
      const periodColumn = I.analysisFamilyOf(req.body?.technique) === 'E' ? String(window.column || '').trim() : '';
      const statement = I.readinessStatement(table, {
        columns: req.body?.columns || [],
        filters: req.body?.filters || [],
        window,
        periodColumn,
        historyColumn: req.body?.history ? String(window.column || '').trim() : '',
      });
      const rows = await sqlRows(req.dbHost, appReadToken(req), warehouseId, statement);
      const counted = I.readinessFromRow(rows[0] || {}, statement.columns);
      const history_reason = I.historyShortfall(counted, req.body?.history);
      res.json({ skipped: false, ...counted, ...(history_reason ? { history_reason } : {}), minimum_rows: I.analysisMinimumRows(req.body?.technique), technique: String(req.body?.technique || '') });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/inspire/implement/group-counts', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const top = Number(req.body?.top) || 0;
      if (top && (!Number.isInteger(top) || top > GR.GROUP_MAX_GROUPS)) {
        return res.status(400).json({ error: `top must be a whole number up to ${GR.GROUP_MAX_GROUPS}` });
      }
      await refuseMetricView(req, warehouseId, q(req, 'table'), { unknownType: true });
      const statement = I.groupCountsStatement(q(req, 'table'), req.body?.columns || [], {
        filters: req.body?.filters || [],
        window: req.body?.window || {},
        top,
      });
      if (!statement) return res.status(400).json({ error: top ? 'name one group column to list its values' : `name between 1 and ${I.GROUP_COUNT_MAX_COLUMNS} group columns to count` });
      const token = appReadToken(req);
      const rows = await sqlRows(req.dbHost, token, warehouseId, statement);
      const cap = top || I.GROUP_COUNT_LIMIT;
      const truncated = rows.length > cap;
      const kept = truncated ? rows.slice(0, cap) : rows;
      // REQ-380: an empty list says why, from one count under the same filters (only when the list is empty).
      let reason = '';
      if (!rows.length) {
        const column = String((req.body?.columns || [])[0] ?? '').trim();
        const counted = await sqlRows(req.dbHost, token, warehouseId, I.groupReasonStatement(q(req, 'table'), column, {
          filters: req.body?.filters || [], window: req.body?.window || {},
        }));
        reason = I.groupEmptyReason(counted[0], column);
      }
      res.json({ truncated, reason, groups: kept.map((r) => ({ ...r, records: Number(r.records) || 0 })) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-612: describe the rows to keep in words; the model proposes filters, lib/dataFocus.js drops every value the column does not hold.
  app.post('/api/inspire/implement/describe-focus', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const description = String(req.body?.description || '').trim();
      const tables = [...new Set((Array.isArray(req.body?.tables) ? req.body.tables : []).map((t) => String(t).trim()).filter(Boolean))].slice(0, 20);
      if (!description || !tables.length) return res.status(400).json({ error: 'describe the rows to keep and pick at least one table' });
      const token = appReadToken(req);
      for (const table of tables) await refuseMetricView(req, warehouseId, table, { unknownType: true });
      res.json(await DF.proposeFocus({
        description,
        tables,
        readColumns: (table) => I.readPickedTable(table, () => sqlRows(req.dbHost, token, warehouseId, DF.commentedColumnsStatement(table))),
        readValues: async (table, column) => (await I.readPickedTable(table, () => sqlRows(req.dbHost, token, warehouseId, I.columnValuesStatement(table, column, DF.TOP_VALUES)))).map((r) => r.value).filter((v) => v != null && v !== ''),
        ask: (messages) => askChatModel(req, messages, FB.JSON_ANSWER_MAX_TOKENS),
      }));
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/serving-endpoints', requireToken, async (req, res) => {
    try {
      const got = await jsonOf(dbFetch, req.dbHost, req.dbToken, '/api/2.0/serving-endpoints');
      if (!got.ok) return PM_ERROR.sendFailure(res, got.status, got.data.message || got.data.error || 'serving endpoints are not available');
      const endpoints = (got.data.endpoints || []).map((e) => ({ name: e.name, state: e.state?.ready || e.state, task: e.task }));
      res.json({ endpoints });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/principals', requireToken, async (req, res) => {
    try {
      const filter = q(req, 'q').slice(0, 80);
      if (filter.length < 2) return res.json({ principals: [] });
      // REQ-131: a group search reads the Groups directory only, a user search the Users directory only; no type searches both.
      const type = q(req, 'type');
      const wantUsers = type !== 'group';
      const wantGroups = type !== 'user';
      const encoded = encodeURIComponent(`userName co "${filter}" or displayName co "${filter}"`);
      const groupEncoded = encodeURIComponent(`displayName co "${filter}"`);
      const read = (kind, expression) => jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/preview/scim/v2/${kind}?filter=${expression}&count=20`);
      const [users, groups] = await Promise.all([wantUsers ? read('Users', encoded) : null, wantGroups ? read('Groups', groupEncoded) : null]);
      const principals = [];
      for (const u of (users && users.data.Resources) || []) {
        principals.push({ type: 'user', name: u.userName || u.displayName, display: u.displayName || u.userName });
      }
      for (const g of (groups && groups.data.Resources) || []) {
        principals.push({ type: 'group', name: g.displayName, display: g.displayName });
      }
      res.json({ principals });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/output-check', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const held = await movedResultTable(req, warehouseId, useCaseId, q(req, 'table'));
      const checked = await checkManagedOutput(req, warehouseId, held ? held.to : q(req, 'table'), useCaseId, true, {}, q(req, 'table'));
      const moved = checked.moved || held;
      res.json(moved ? { ...checked.output, result_table_moved: moved } : checked.output);
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-408: the picked whole catalogs of this request's run, for the App read offers the build raises (empty without a readable scope).
  async function buildScopeOf(req, warehouseId) {
    try {
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      return { wholeCatalogs: await wholeCatalogsOf(req, warehouseId, catalog, schema, sessionIdOf(req)) };
    } catch {
      return {};
    }
  }

  async function sourceVerdict(req, warehouseId, useCase, latest, resultTable = '', scope = null) {
    const spec = latest && latest.spec_json;
    const withOutput = I.withResultTable(spec || {}, resultTable || (spec && spec.config && spec.config.result_table) || '');
    return sourceAccess(req, warehouseId, I.checkedSourceTables(withOutput, I.useCaseTables(useCase || {})), 'build', scope || await buildScopeOf(req, warehouseId), true);
  }

  const NO_READS = { refusal: null, skipped: [], uncheckedWarnings: [] };

  async function sourceCheckOf(req, warehouseId, useCase, spec, history, perTable = true) {
    if (!sourcesReadBy(spec, history)) return { refusal: null, reads: NO_READS, app_unreadable: null };
    // REQ-324: the App's probes and the person's read plan are independent, so they run together.
    const tables = I.sourceTables(spec, I.useCaseTables(useCase));
    warmListings(req, tables);
    const [sourced, reads] = await Promise.all([sourceAccess(req, warehouseId, tables, 'build', () => buildScopeOf(req, warehouseId), perTable), U.runReadPlan(dbFetch, req, { tables })]);
    const blocking = I.blockingMissingTables(sourced.missing, spec, useCase);
    const refusal = sourced.app_unreadable
      ? Object.assign(I.badRequest(sourced.app_unreadable.text, 409), { details: { missing_tables: sourced.missing, app_unreadable: sourced.app_unreadable } })
      : blocking.length
        ? Object.assign(I.badRequest(I.missingTablesMessage(blocking), 409), { details: { missing_tables: blocking, app_unreadable: null } })
        : unreadableOf(req, spec, useCase, reads);
    return { refusal, reads, app_unreadable: sourced.app_unreadable || null, sample_copies: sourced.sample_copies || [] };
  }

  function sourcesReadBy(spec, history) {
    if (spec?.uninstall) return false;
    let refills = true;
    try {
      refills = I.planSubmission(history, spec, true).summary.refill;
    } catch {
      refills = true;
    }
    return refills || ['genie_space', 'app', 'alert'].some((name) => spec?.outputs?.[name] === true) || !I.previousBuilt(history);
  }

  function unreadableOf(req, spec, useCase, reads) {
    if (reads.refusal) return unreadableRefusal(reads.refusal.message, reads.refusal.status, reads.refusal.unreadable, reads.refusal);
    const gone = new Set(reads.skipped.map((t) => t.toLowerCase()));
    const picks = I.sourcePicks(spec, I.useCaseTables(useCase)).filter((p) => gone.has(p.chosen.toLowerCase()));
    const main = picks.find((p) => p.original.toLowerCase() === I.primaryTableOf(useCase).toLowerCase());
    return main ? unreadableRefusal(`${U.runUnreadableTablesText([main.chosen])}. It is the primary table, so go/inspire cannot build without it.`, 403, [main.chosen], U.readPermissions(req, [main.chosen])) : null;
  }

  async function preflightOf(req, res) {
    try {
      const { probe, unknown, timings } = createPreflightProbes(preflightBudgetMs);
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const resultTable = q(req, 'result_table');
      const appName = q(req, 'app_name');
      const mergeApp = q(req, 'merge_app');
      const appWarehouse = appName && I.IMPLEMENT_MERGE_ID_RE.test(q(req, 'app_warehouse')) ? q(req, 'app_warehouse') : '';
      const wantsAlert = q(req, 'alert') === '1';
      const wantsGenie = q(req, 'genie') === '1';
      const wantsDashboard = q(req, 'dashboard') !== '0';
      const shares = q(req, 'share') === '1';
      const principals = principalsOf(req);
      if (I.resultTableNameError(resultTable)) throw I.badRequest(I.resultTableNameError(resultTable));
      const seen = (value, fallback) => (value === UNKNOWN ? fallback : value);
      // REQ-1260: reads that need nothing from another stage start now and overlap the identity, features and warehouse reads and the output check.
      const useCaseRow = loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      useCaseRow.catch(() => {});
      const useCaseStage = probe('use_case', () => useCaseRow);
      const historyProbe = probe('build_history', () => loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId));
      let historyTimer = null;
      const historyLate = new Promise((resolve) => {
        historyTimer = setTimeout(() => { unknown.push({ probe: 'build_history', why: `did not answer within ${(historySoftMs / 1000).toFixed(1)} s` }); resolve(UNKNOWN); }, historySoftMs);
      });
      const historyStage = Promise.race([historyProbe, historyLate]);
      historyStage.then(() => clearTimeout(historyTimer), () => clearTimeout(historyTimer));
      historyProbe.catch(() => {});
      const builderStage = probe('builder_identity', async () => { const me = await loadBuilderPrincipal(req); return (me && me.displayName) || builderLabelOf(me); });
      const capabilitiesStage = q(req, 'capabilities') === '1'
        ? probe('capabilities', () => loadCapabilities(req, [appName || mergeApp ? 'app' : '', wantsGenie && 'genie_space', wantsDashboard && 'dashboard', wantsAlert && 'alert'].filter(Boolean)))
        : null;
      // A stage that fails after the route already answered an error must not surface as an unhandled rejection.
      [useCaseStage, historyStage, builderStage, capabilitiesStage].forEach((stage) => stage && stage.catch(() => {}));
      const warehouseStage = probe('warehouse', () => jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/sql/warehouses/${encodeURIComponent(warehouseId)}`));
      const warehouseNameOf = (read) => { const got = seen(read, { ok: false, status: 0, data: {} }); return got.ok ? (got.data.name || warehouseId) : warehouseId; };
      // REQ-324: the output check and the use case and build record reads do not depend on each other, so they run together.
      const outputStage = probe('output', async () => {
        try {
          const viewed = [wantsDashboard && 'the dashboard', wantsGenie && 'the Genie Agent'];
          const held = await movedResultTable(req, warehouseId, useCaseId, resultTable, historyStage.then((done) => (done === UNKNOWN ? null : done)));
          const checked = await checkManagedOutput(req, warehouseId, held ? held.to : resultTable, useCaseId, Boolean(appName || mergeApp),
            { principals, warehouseName: warehouseStage.then(warehouseNameOf), viewed, appWarehouse, useCase: useCaseRow }, resultTable);
          return { output: checked.output, outputError: '', moved: checked.moved || held };
        } catch (err) {
          return { output: null, outputError: err.message || String(err), moved: null };
        }
      });
      // The source check needs the use case and the history; a read that did not answer leaves it unknown, and the build checks it again.
      const specSentOf = (history) => (req.body?.spec && typeof req.body.spec === 'object' ? req.body.spec : ((history[0] && history[0].spec_json) || {}));
      const firstSpec = I.withResultTable(specSentOf([]), resultTable || (specSentOf([]).config && specSentOf([]).config.result_table) || '');
      const firstSources = useCaseStage.then((useCaseDone) => (useCaseDone === UNKNOWN || useCaseDone === null
        ? UNKNOWN : probe('sources', () => sourceCheckOf(req, warehouseId, useCaseDone, firstSpec, [], false))));
      firstSources.catch(() => {});
      const sourcesStage = Promise.all([useCaseStage, historyStage, firstSources]).then(async ([useCaseDone, historyDone, firstRead]) => {
        const history = seen(historyDone, []);
        const sent = specSentOf(history);
        const checkSpec = I.withResultTable(sent, resultTable || (sent.config && sent.config.result_table) || '');
        if (useCaseDone !== UNKNOWN && useCaseDone !== null && sourcesReadBy(checkSpec, history)
          && JSON.stringify(I.sourceTables(checkSpec, I.useCaseTables(useCaseDone))) === JSON.stringify(I.sourceTables(firstSpec, I.useCaseTables(useCaseDone)))) return { checkSpec, sourcesRead: firstRead };
        return { checkSpec, sourcesRead: useCaseDone === UNKNOWN || useCaseDone === null ? UNKNOWN : await probe('sources', () => sourceCheckOf(req, warehouseId, useCaseDone, checkSpec, history, false)) };
      });
      sourcesStage.catch(() => {});
      const [principalRead, features, warehousesRead, appRead] = await Promise.all([
        probe('identity', () => loadTokenPrincipal(req)),
        loadFeatures(req, probe),
        warehouseStage,
        appName ? probe('app', () => jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/apps/${encodeURIComponent(appName)}`)) : null,
      ]);
      const principal = seen(principalRead, {});
      const existingApp = seen(appRead, null);
      const warehouseName = warehouseNameOf(warehousesRead);
      const [outputRead, useCaseRead, historyRead] = await Promise.all([
        outputStage, useCaseStage, historyStage,
      ]);
      const { output, outputError, moved } = seen(outputRead, { output: null, outputError: 'the access check did not answer in time', moved: null });
      const useCaseNow = seen(useCaseRead, null);
      const historyNow = seen(historyRead, []);
      const outputDetail = output && (output.write.ok ? `${output.write.detail}; ${output.safety.detail}` : output.write.detail);
      const denied = !output && I.isReadDenied(outputError);
      const unchecked = denied
        ? { ok: false, detail: 'not checked, because the warehouse could not run the access check' }
        : { ok: true, detail: 'not checked yet', warn: PREFLIGHT_RECHECK };
      const checks = {
        warehouse: output
          ? { ok: true, detail: `${warehouseName} ran the access check for you` }
          : { ok: !denied, detail: `${warehouseName} could not run a statement for you: ${outputError}`, ...(denied ? {} : { warn: PREFLIGHT_RECHECK }) },
        output: output
          ? { ok: output.write.ok && output.safety.ok, ...(output.safety.warn ? { warn: true } : {}), detail: moved ? `${moved.detail}; ${outputDetail}` : outputDetail }
          : unchecked,
      };
      if (output && output.model) checks.model = output.model;
      const { checkSpec: askedSpec, sourcesRead: speculated } = await sourcesStage;
      const finalTable = moved ? moved.to : (resultTable || (specSentOf(historyNow).config && specSentOf(historyNow).config.result_table) || '');
      // The source check ran beside the output check with the asked-for result table; a moved table is the only change that needs a second run.
      const checkSpec = I.withResultTable(specSentOf(historyNow), finalTable);
      const sourcesRead = finalTable === askedSpec.config.result_table || useCaseNow === null
        ? speculated
        : await probe('sources', () => sourceCheckOf(req, warehouseId, useCaseNow, checkSpec, historyNow, false));
      const verdict = seen(sourcesRead, { refusal: null, reads: NO_READS, app_unreadable: null, sample_copies: [] });
      // REQ-131, REQ-260: the detail is plain words; the GRANT statements ride the check's Permission Required entry (BuildNext raises it)
      const sourcePermission = verdict.refusal?.details?.app_unreadable?.permissions?.[0];
      checks.sources = sourcesRead === UNKNOWN
        ? { ok: true, warn: PREFLIGHT_RECHECK, detail: 'unknown: the source access check did not answer in time' }
        : verdict.refusal
        ? { ok: false, detail: verdict.refusal.message, ...(verdict.refusal.details?.missing_tables ? { missing: true } : {}),
          ...(sourcePermission ? { permission: sourcePermission } : {}) }
        : { ok: true, detail: 'the App can read every source of this use case' };
      if (shares) checks.result_grant = I.shareCheck(output ? output.grant : null);
      if (appName) {
        const name = I.appNameCheck(appName, existingApp && existingApp.ok ? existingApp.data : null, { useCaseId, sessionId: sid });
        if (!name.ok) {
          const free = seen(await probe('free_app_name', () => freeAppName(dbFetch, req.dbHost, req.dbToken, appName)), '');
          if (free) Object.assign(name, { name: appName, suggested: free });
        }
        checks.app_name = name;
        if (name.creates) checks.app_access = output ? output.app : unchecked;
        const swaps = !name.creates && I.appWarehouseMoves(existingApp && existingApp.ok ? existingApp.data : null, appWarehouse || warehouseId);
        if ((name.creates && appWarehouse && appWarehouse !== warehouseId) || swaps) {
          checks.app_warehouse = output ? output.app_warehouse : unchecked;
        }
        if (!features.apps) checks.apps = { ok: false, detail: 'this workspace cannot create Databricks Apps' };
        else checks.apps = I.appsRoomCheck(name.creates);
      } else if (mergeApp) {
        checks.app_access = output ? output.app : unchecked;
      }
      checks.genie_code = GC.genieCodeLine(features.genie_code);
      if (wantsGenie) {
        checks.genie_spaces = { ok: features.genie_spaces, detail: features.genie_spaces ? 'the App can create Genie Agents' : 'the App cannot create Genie Agents in this workspace' };
      }
      if (wantsAlert) {
        checks.alerts = { ok: features.alerts, detail: features.alerts ? 'the App can create SQL alerts' : 'the App cannot create SQL alerts in this workspace' };
      }
      const [builder, capabilities] = await Promise.all([builderStage, capabilitiesStage]);
      const copyCollision = I.sampleCopyCollision(checkSpec.config.result_table, verdict.sample_copies);
      if (copyCollision) throw I.badRequest(copyCollision);
      res.json({
        ok: Object.values(checks).every((c) => c.ok),
        // The App's principal is the identity a build runs as; a service principal has no user name, so the label falls back to the App's name.
        identity: (output && output.identity) || (builder === UNKNOWN ? '' : builder) || P.principalOf(principal).username,
        checks,
        ...(appName || mergeApp ? {} : { new_app: output ? output.app : unchecked }),
        features,
        ...(capabilities === null ? {} : { capabilities: seen(capabilities, { unknown: true, why: 'the capability check did not answer in time' }) }),
        ...(unknown.length ? { unknown } : {}),
        timings,
        ...(moved ? { result_table_moved: moved } : {}),
        app_unreadable: displayOffer(verdict.app_unreadable),
        sample_copies: verdict.sample_copies.length ? { tables: verdict.sample_copies, schema: I.sampleCopyTarget(checkSpec.config.result_table, verdict.sample_copies[0]).split('.').slice(0, 2).join('.') } : null,
      });
    } catch (err) {
      sendError(res, err);
    }
  }
  const preflightWithin = (req, res) => requestReads.within(() => runWithRequestDeadline(() => preflightOf(req, res), preflightBudgetMs));
  app.get('/api/inspire/implement/preflight', requireToken, preflightWithin);
  app.post('/api/inspire/implement/preflight', requireToken, preflightWithin);

  app.get('/api/inspire/implement/destinations', requireToken, async (req, res) => {
    try {
      const destinations = [];
      let pageToken = '';
      for (let page = 0; page < 10; page += 1) {
        const got = await jsonOf(dbFetch, req.dbHost, req.dbToken,
          `/api/2.0/notification-destinations?page_size=100${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`);
        if (!got.ok) {
          return PM_ERROR.sendFailure(res, got.status, got.data.message || got.data.error || 'notification destinations are not available');
        }
        destinations.push(...I.destinationsFromList(got.data));
        pageToken = String(got.data.next_page_token || '');
        if (!pageToken) break;
      }
      res.json({ destinations });
    } catch (err) {
      sendError(res, err);
    }
  });

  async function goneMergeAssets(req, assets) {
    const names = I.IMPLEMENT_MERGE_OUTPUTS.filter((name) => assets[name]);
    const got = await Promise.all(names.map((name) => jsonOf(dbFetch, req.dbHost, req.dbToken, I.mergeTargetPath(name, assets[name])).catch(() => null)));
    return names.filter((_name, i) => got[i] && got[i].status === 404);
  }

  async function refuseMissingSources(req, warehouseId, spec, useCase) {
    const verdict = await sourceCheckOf(req, warehouseId, useCase, spec, []);
    if (verdict.refusal) throw verdict.refusal;
  }

  async function grantNewAppsAccess(req, token, warehouseId, table) {
    const { catalog } = I.tableParts(table);
    const facts = I.catalogAccessFacts(await sqlRows(req.dbHost, token, warehouseId, I.outputAccessStatement(table)));
    let decided = I.catalogAccessDecision('', catalog, facts.accountUsers, facts.person, [], false);
    if (decided.decision === 'grant') {
      const below = await sqlRows(req.dbHost, token, warehouseId, I.belowCatalogStatement(catalog));
      decided = I.catalogAccessDecision('', catalog, facts.accountUsers, facts.person, below, false);
    }
    const { ran, failed } = decided.decision === 'grant' ? await runPersonGrants(req, token, warehouseId, [I.newAppsCatalogGrant(catalog)]) : { ran: [], failed: [] };
    if (failed.length) throw I.badRequest(`go/inspire could not grant with your sign-in: ${failed.join('; ')}`, 403);
    return { ...decided, ran, detail: I.newAppsAccessText(catalog, decided.decision, decided.real) };
  }

  app.post('/api/inspire/implement/grant-access', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const kind = q(req, 'kind');
      if (!I.IMPLEMENT_GRANT_KINDS.includes(kind)) throw I.badRequest(`kind must be one of ${I.IMPLEMENT_GRANT_KINDS.join(', ')}`);
      // REQ-418: a grant is the signed-in person's own act (their GRANT right), so it runs with their sign-in, never the App's token.
      const token = P.forwardedTokenOf(req);
      if (!token) throw I.badRequest(I.IMPLEMENT_GRANT_NO_SIGN_IN, 401);
      if (kind === 'new_apps') {
        const table = q(req, 'table');
        if (I.resultTableNameError(table, 'table')) throw I.badRequest(I.resultTableNameError(table, 'table'));
        return res.json({ kind, ...(await grantNewAppsAccess(req, token, warehouseId, table)) });
      }
      const raw = Array.isArray(req.body && req.body.tables) ? req.body.tables : [];
      const tables = I.uniqueTables(raw.map((t) => String(t == null ? '' : t).trim()).filter(Boolean)).slice(0, 50);
      const bad = tables.map((t) => I.resultTableNameError(t, 'tables')).find(Boolean);
      if (!tables.length || bad) throw I.badRequest(bad || 'tables must be a list of catalog.schema.table names');
      // A request made for one use case grants only that use case's own source tables (its saved involved tables, and the swaps its
      // build chose). A request with no use case, such as the Build page's own protections, is unchanged.
      if (q(req, 'use_case_id')) await requireBuildSources(req, warehouseId, tables, req.body && req.body.spec ? (await askedSpec(req)).asked : null);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const wholeCatalogs = await wholeCatalogsOf(req, warehouseId, catalog, schema, sessionIdOf(req));
      return res.json({ kind, ...(await grantSourceAccess(req, token, warehouseId, tables, 'build', { wholeCatalogs })) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-408: a copyable grant list is shaped for display at schema level (catalog level for a whole-catalog pick). Grant still runs the exact
  // statements the route derived; this only changes the copy text the response carries.
  function displayOffer(offer, wholeCatalogs = []) {
    return offer && Array.isArray(offer.grants) ? { ...offer, grants: offer.grants } : offer;
  }

  // REQ-408: the catalogs the run picked whole (its saved launch scope). Empty when the run has no readable scope, so the dialog asks per schema.
  function wholeCatalogsFrom(session, sid) {
    try {
      return U.ucMetadataParts(notebookParamsFromSessionForGenerateRun(session, sid)['01_uc_metadata']).catalogs;
    } catch {
      return [];
    }
  }

  async function wholeCatalogsOf(req, warehouseId, catalog, schema, sid) {
    try {
      return wholeCatalogsFrom(await loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid), sid);
    } catch {
      return [];
    }
  }

  function appReadsPermissions(left, record, principals, app, wholeCatalogs = []) {
    if (record.objects) {
      // REQ-300: one plain reason per grantee; the dialog says the copy line once, so no entry repeats an ask.
      const granted = (principals || []).map((p) => {
        const statements = left.flatMap((t) => t.grants.filter((g) => I.appReadGrantFor(g, p)));
        return PM.permissionRequired({ statements, principal: p, exact: true, why: I.opensAppSentence(p, record.app_name || '') });
      }).filter(Boolean);
      // A user-authorization App reads a source table directly: its viewers get the App's views, never the raw table. The App must be
      // rebuilt to read through a view; nothing here is a grant to run, so the sentence is a plain step and never copied (REQ-300, REQ-301).
      const direct = record.mode === 'user' && (record.sources || []).length ? record.sources : [];
      const rebuild = direct.length ? [PM.permissionRequired({ principal: record.app_name || '', instructions: [
        `The App ${record.app_name || ''} reads ${direct.join(', ')} directly, so its viewers cannot see that data. `
        + 'A rebuild reads them through the App views.'] })] : [];
      return [...granted, ...rebuild].filter(Boolean);
    }
    // The same statements the card and Check again show: the live plan's grants, never a second list. REQ-226: the grantee is the App's
    // service principal read at run time; a statement for any other principal is dropped.
    const permission = I.appIdentityReadPermission(left, app?.id || record.app, app?.name || record.app_name || '', wholeCatalogs);
    return permission ? [permission] : [];
  }

  // The read check can outlast the proxy, so the answer is bounded by the launch deadline: past it the page gets { state: 'checking' } and asks again.
  app.post('/api/inspire/implement/app-reads', requireToken, async (req, res) => {
    const done = appReadsAnswer(req, res).catch(() => {});
    await raceLaunchCheck(done).catch(() => { if (!res.headersSent) res.json({ state: 'checking' }); });
  });

  const appReadsAnswer = async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = sessionIdOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const action = String((req.body && req.body.action) ?? 'check');
      if (!['check', 'grant'].includes(action)) throw I.badRequest('action must be check or grant');
      const record = I.appReadsRecord(await appRecordOf(req, warehouseId, catalog, schema, sid, useCaseId));
      if (!record) return res.json({ state: 'readable', tables: [], ran: [], failed: [], text: I.appReadsText([], '') });
      const { left, ran, failed, principals, app } = await appReads(req, warehouseId, record, action === 'grant');
      const was = record.tables.map((t) => `${t.table}:${t.owner}:${t.grants.join(';')}`).join('|');
      const now = left.map((t) => `${t.table}:${t.owner}:${t.grants.join(';')}`).join('|');
      // A Check only reads: the stored unread list changes on a grant, never on a check.
      if (action === 'grant' && was !== now && !record.objects) {
        const update = I.appReadsUpdateStatement(I.implementTableName(catalog, schema), record.row, left);
        await executeSql(req.dbHost, req.dbToken, warehouseId, update.sql, update.parameters);
      }
      // The App's name is the record's: the identity read for the App's service principal is named by the platform, not the App.
      const liveApp = app ? { id: app.id, name: record.app_name || app.name } : { id: record.app, name: record.app_name };
      // A Check shows what the App still needs, with its SQL, to anyone who can see the record: the person who cannot grant hands it
      // to the owner (REQ-042). Only a Grant changes access, and the route policy owns that rule.
      const wholeCatalogs = await wholeCatalogsOf(req, warehouseId, catalog, schema, sid);
      res.json({ state: left.length ? 'unreadable' : 'readable', app: liveApp.id, app_name: liveApp.name, mode: record.mode || '', objects: !!record.objects, principals,
        tables: left.map((t) => ({ ...t, grants: t.grants })), ran, failed, refused: action === 'grant' && failed.length > 0, text: I.appReadsText(left, liveApp.name, failed),
        permissions: appReadsPermissions(left, record, principals, liveApp, wholeCatalogs) });
    } catch (err) {
      // C47-CUJ-C-F13: who may open the App is unknown to this person (403): a plain 200 answer, never a console error; nothing is granted.
      if (err.audienceUnknown) return res.json({ state: 'unknown', tables: [], ran: [], failed: [], text: err.message });
      // REQ-089: the page's own check asks `quiet`: a built App that is gone has nothing to grant, a plain 200 and never a console 404.
      // A caller that does not ask keeps the 404 and its message (RC7W-W8-04).
      if (err.appGone && req.body && req.body.quiet === true) return res.json({ state: 'unknown', tables: [], ran: [], failed: [], text: err.message });
      sendError(res, err);
    }
  };

  app.post('/api/inspire/implement/create-schema', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const token = P.forwardedTokenOf(req);
      if (!token) throw I.badRequest(I.IMPLEMENT_GRANT_NO_SIGN_IN, 401);
      const catalog = String((req.body && req.body.catalog) ?? '').trim();
      const schema = String((req.body && req.body.schema) ?? '').trim();
      const bad = G.placeNameProblem(catalog, 'catalog') || (schema ? G.placeNameProblem(schema, 'schema') : '');
      if (bad) throw I.badRequest(bad);
      const tags = schema && req.body && req.body.tags && typeof req.body.tags === 'object' ? req.body.tags : null;
      let found = {};
      if (tags) {
        const { rows } = await useCaseSchemaRows(req, warehouseId, catalog, [schema], await appTokenOf(req));
        found = I.useCaseSchemaFacts(rows).schemas[schema.toLowerCase()] || {};
        const who = { inspireDatabase: dbOf(req, splitInspireDatabase).inspire_database, useCaseId: String(tags.inspire_use_case_id ?? '').trim() };
        const held = I.useCaseSchemaOwner(found, { ...who, sessionId: String(tags.inspire_session_id ?? '').trim() });
        if (held === 'foreign') throw I.badRequest(ownSchemaClashNote(schema, found, '', who), 409);
        // REQ-478: an earlier install's schema Inspire holds no right on is never reused: the Results step picks the next own schema
        if (held === 'stranded') throw I.badRequest(I.ownSchemaStrandedNote(schema, ''), 409);
      }
      const ensure = I.useCaseSchemaEnsure(found, tags);
      if (ensure.create) await executeSql(req.dbHost, token, warehouseId, G.createPlaceSql(catalog, schema));
      if (!tags) return res.json({ catalog, schema });
      const warnings = [];
      const permissions = [];
      // SEC-04: the person's own sign-in creates, tags and grants the schema (the route policy is `yours`), so the App never acts on a
      // place a person names. The control log is the App's own tracking table, so it is written with the App's token.
      const sid = String(tags.inspire_session_id ?? '').trim();
      const useCaseId = String(tags.inspire_use_case_id ?? '').trim();
      // Recorded only when the App creates the schema now; an existing schema was created by an earlier run, and the log says so.
      if (ensure.create && isInt64Id(sid) && I.IMPLEMENT_USE_CASE_ID_RE.test(useCaseId)) {
        const requester = (await personOf(req)).username || '';
        const { catalog: inspireCatalog, schema: inspireSchema } = dbOf(req, splitInspireDatabase);
        const logTable = C.controlLogTableName(inspireCatalog, inspireSchema);
        try {
          const appSql = await appTokenOf(req);
          await executeSql(req.dbHost, appSql, warehouseId, C.controlLogCreateSql(logTable));
          const row = C.controlLogInsert(logTable, { sessionId: sid, useCaseId, asset: 'schema', assetId: `${catalog}.${schema}`, action: 'create',
            result: 'done', message: `Schema ${catalog}.${schema} created by ${requester || 'a signed-in person'}`, actedBy: requester });
          await executeSql(req.dbHost, appSql, warehouseId, row.sql, row.parameters);
        } catch (err) {
          warnings.push(`go/inspire could not record who requested ${catalog}.${schema}: ${String((err && err.message) || err).slice(0, 200)}`);
        }
      }
      const tagged = ensure.tag ? I.useCaseSchemaTagsSql(catalog, schema, tags) : '';
      if (tagged) {
        await executeSql(req.dbHost, token, warehouseId, tagged)
          .catch((err) => warnings.push(`go/inspire could not tag ${catalog}.${schema}: ${String((err && err.message) || err).slice(0, 200)}`));
      }
      {
        // REQ-418: the build runs as the App's service principal, which is the identity the use case schema is granted to.
        const builder = await loadBuilderPrincipal(req);
        const grant = I.useCaseSchemaBuilderGrant(catalog, schema, builder.applicationId || builder.userName);
        const { failed } = grant ? await runPersonGrants(req, token, warehouseId, [grant]) : { failed: ['go/inspire could not read who it builds as'] };
        if (failed.length) {
          warnings.push(`go/inspire may not write to ${catalog}.${schema} until your data owner grants `
            + `${I.USE_CASE_SCHEMA_BUILDER_PRIVILEGES} on it: ${failed.join('; ')}`);
          if (grant) permissions.push(PM.builderPermission(catalog, grant, builder.applicationId || builder.userName));
        }
      }
      res.json({ catalog, schema, warnings, existed: Boolean(found.exists), ...(permissions.length ? { permissions } : {}) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-323: the latest run of every row in one warehouse statement (I.latestRunsStatement). If one summary table is missing, the batch
  // fails, so each summary table is then read on its own: the use cases with a table that exists keep their runs.
  async function latestRunsOf(req, warehouseId, rows, historyOf) {
    for (const row of rows) if (row) row.older_build = I.olderBuildNote(historyOf(row.use_case_id), buildStamp());
    const withRuns = rows.filter((row) => row && I.runSummaryTable(row));
    if (!withRuns.length) return;
    const entries = withRuns.map((row) => ({ summaryTable: I.runSummaryTable(row), useCaseId: row.use_case_id }));
    const readRuns = async (group) => I.latestRunsFrom(await sqlRows(req.dbHost, req.dbToken, warehouseId, I.latestRunsStatement(group)));
    const missing = (err) => isMissingTableError(err) || I.isMissingColumnError(err);
    let byUseCase;
    try {
      byUseCase = await readRuns(entries);
    } catch (err) {
      if (!missing(err)) return;
      byUseCase = new Map();
      const tables = [...new Set(entries.map((entry) => entry.summaryTable))];
      for (const table of tables) {
        const group = entries.filter((entry) => entry.summaryTable === table);
        try {
          for (const [id, run] of await readRuns(group)) byUseCase.set(id, run);
        } catch (groupErr) {
          if (!missing(groupErr)) continue;
        }
      }
    }
    for (const row of withRuns) row.latest_run = byUseCase.get(String(row.use_case_id)) || I.latestRunFrom([]);
  }

  // REQ-231: who pressed Stop on this run, from the control log. A read that fails is no record, so the run reads as outside Inspire.
  // `stops` is an optional shared read of every Stop of the session (see sessionStopsReader), so a page of many rows reads the log once.
  async function stoppedByOf(req, row, runId, stops = null) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    try {
      const rows = stops ? await stops()
        : await sqlRows(req.dbHost, req.dbToken, warehouseOf(req), C.controlLogSelect(C.controlLogTableName(catalog, schema), { sessionId: sessionIdOf(req), useCaseId: row.use_case_id, limit: 200 }));
      return C.stoppedByRecord(rows, { runId, jobId: row.job_id });
    } catch (err) {
      console.warn(`implement stop record read failed: ${err.message}`);
      return null;
    }
  }

  // One warehouse read of the session's Stops, started by the first row that needs it and shared by the rest.
  function sessionStopsReader(req) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    let read = null;
    return () => {
      if (!read) read = sqlRows(req.dbHost, req.dbToken, warehouseOf(req), C.controlLogCancelsSelect(C.controlLogTableName(catalog, schema), { sessionId: sessionIdOf(req) }));
      return read;
    };
  }

  // `deferred` (the history page): the ended-run write is collected, not sent, and the caller sends the whole page as one statement.
  async function stalledOf(req, row, stops = null, deferred = null) {
    if (!row || (!I.IMPLEMENT_ACTIVE_STATUSES.includes(row.status) && !I.implementEndedRecord(row))) return null;
    const runId = String(row.implement_run_id ?? '');
    const got = /^\d{1,19}$/.test(runId)
      ? await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${runId}`).catch(() => null)
      : null;
    const runState = got && got.ok && got.data && got.data.state ? got.data.state : {};
    const stopper = String(runState.result_state || '') === 'CANCELED' ? await stoppedByOf(req, row, runId, stops) : null;
    const stalled = I.implementStalled(row, got && got.ok ? got.data : null, Date.now(), stopper);
    if (deferred) {
      deferred.push({ row: { session_id: sessionIdOf(req), ...row }, stalled, target: row });
      return stalled;
    }
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const ended = I.implementRunEndedStatement(I.implementTableName(catalog, schema), { session_id: sessionIdOf(req), ...row }, stalled);
    if (!ended) return stalled;
    try {
      await executeSql(req.dbHost, req.dbToken, warehouseOf(req), ended.sql, ended.parameters);
      Object.assign(row, { status: 'failed', status_message: stalled.reason });
      return stalled;
    } catch (e) {
      console.warn(`implement ended-run write failed: ${e.message}`);
      return stalled;
    }
  }

  // c28_history: every ended run of a history page is written by one statement. A failed write is logged and the rows still read as ended.
  async function recordEndedRuns(req, deferred) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const ended = I.implementRunsEndedStatement(I.implementTableName(catalog, schema), deferred);
    if (!ended) return;
    try {
      await executeSql(req.dbHost, req.dbToken, warehouseOf(req), ended.sql, ended.parameters);
      for (const { row, stalled, target } of deferred) {
        if (I.implementRunEndedStatement('t', row, stalled)) Object.assign(target, { status: 'failed', status_message: stalled.reason });
      }
    } catch (e) {
      console.warn(`implement ended-run write failed: ${e.message}`);
    }
  }

  async function askedSpec(req) {
    const sid = sessionIdOf(req);
    const warehouseId = warehouseOf(req);
    const { inspire_database, catalog, schema } = dbOf(req, splitInspireDatabase);
    const sent = req.body?.spec || req.body;
    const draftId = I.validateImplementSpec(I.withInspireUrl(sent, appBaseUrl(req))).spec.use_case_id;
    const history = draftId && I.IMPLEMENT_USE_CASE_ID_RE.test(draftId)
      ? await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, draftId) : [];
    const legacyAccess = I.legacyAppAccess(history);
    const impact = I.implementNotebookImpact(I.implementCarried(history).status);
    const live = I.previousBuilt(history);
    const raw = I.withInspireUrl(live ? sent : I.withMvpApp(sent), appBaseUrl(req));
    const { spec: asked, errors } = I.validateImplementSpec(raw, { legacyAccess, impact, appExperience: live ? I.appExperienceOf(live.spec_json) : null });
    if (errors.length) throw I.badRequest(errors.join('; '));
    return { sid, warehouseId, inspire_database, catalog, schema, raw, history, legacyAccess, asked };
  }

  async function tableChangeOf(req, warehouseId, history, spec, useCase) {
    const before = I.previousBuilt(history);
    if (!before) return null;
    const previous = I.validateImplementSpec(before.spec_json, { legacyAccess: I.legacyAppAccess(history) }).spec;
    const changes = I.implementTableSwapChanges(previous.data, spec.data);
    const tables = I.uniqueTables(changes.flatMap((c) => [c.replaced, c.chosen]));
    const token = req.dbToken;
    if (tables.length && !token) throw I.badRequest(I.IMPLEMENT_TABLES_NO_SIGN_IN, 401);
    await refuseTableTypes(req, warehouseId, tables, { unknownType: true });
    const read = await Promise.all(tables.map((t) => I.readPickedTable(t, () => sqlRows(req.dbHost, token, warehouseId, I.columnsStatement(t)))));
    const unseen = tables.filter((_t, i) => !read[i].length);
    if (unseen.length) throw I.badRequest(I.implementTablesUnreadable(unseen), 409);
    const columnsOf = (name) => read[tables.findIndex((t) => t.toLowerCase() === name.toLowerCase())];
    const columns = Object.fromEntries(tables.map((t, i) => [t, read[i]]));
    const used = Object.fromEntries(changes.map((c) => [c.original, I.implementUsedColumns(useCase && useCase.data_evidence, c.original, columnsOf(c.replaced))]));
    return { before, previous, change: I.implementTableChange(previous.data, spec.data, used, columns) };
  }

  async function ownerTableChange(req, warehouseId, history, spec, useCase, person) {
    const before = I.previousBuilt(history);
    if (!before || I.implementSettingsOwnerRefusal(before, person.username) || !req.dbToken) return { change: null, error: '' };
    try {
      const got = await tableChangeOf(req, warehouseId, history, spec, useCase);
      return { change: got && got.change.class ? got.change : null, error: '' };
    } catch (err) {
      if (err && err.refusal) throw err;
      return { change: null, error: err.message || String(err) };
    }
  }

  // F23: true when the live App shows this use case's page set aside ("needs its use case built again").
  async function pageSetAsideOf(req, history, useCaseId) {
    const page = I.previousBuilt(history) ? await feedbackPage(req, { history, useCaseId }) : null;
    return Boolean(page && typeof page.set_aside === 'string' && page.set_aside);
  }

  // REQ-1457: an alert emails only workspace users, and the agent refuses any other recipient only after the rest of the MVP is built.
  // Ask the workspace now. A lookup that fails stays silent (the agent still checks); a recipient the live alert already has is kept.
  async function unknownAlertRecipients(req, spec, history) {
    const asked = [...new Set((spec.outputs?.alert ? spec.outputs.alert_recipients || [] : []).map((e) => String(e).trim()).filter(Boolean))];
    if (!asked.length || !req.dbToken) return [];
    let kept = [];
    try { kept = (parseExactJson(I.previousBuilt(history)?.spec_json || '{}').outputs?.alert_recipients || []).map((e) => String(e).toLowerCase()); } catch { /* none kept */ }
    const unknown = [];
    await Promise.all(asked.filter((e) => !kept.includes(e.toLowerCase())).map(async (email) => {
      try {
        const got = await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/preview/scim/v2/Users?filter=${encodeURIComponent(`userName eq "${email.replace(/["\\]/g, '')}"`)}&attributes=userName,active`);
        if (!got.ok) return;
        const found = (got.data.Resources || []).some((r) => r.active !== false && String(r.userName || '').toLowerCase() === email.toLowerCase());
        if (!found) unknown.push(email);
      } catch { /* the agent checks again */ }
    }));
    return asked.filter((e) => unknown.includes(e));
  }

  async function prepareSubmission(req) {
    const { sid, warehouseId, inspire_database, catalog, schema, raw, history, legacyAccess, asked } = await askedSpec(req);
    const scopeIssues = I.firstRunScopeIssues(history, asked);
    if (scopeIssues.refused.length) throw I.badRequest(scopeIssues.refused.join('; '));
    const { spec: kept, warning: asksWarning } = withoutSkippedVibes(I.rollbackSpec(history, asked));
    const rolled = I.withVibePreviousDefault(history, kept);
    const useCaseId = savedIdOf(history, I.validateUseCaseId(rolled.use_case_id)); // UPG-03: a build saved as Nx-Ux is extended under that id
    const moved = await movedResultTable(req, warehouseId, useCaseId, rolled.config.result_table, history);
    const chosen = moved ? I.withResultTable(rolled, moved.to) : rolled;
    const [session, useCase, person] = await Promise.all([
      loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid),
      loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId),
      personOf(req),
    ]);
    if (!useCase) throw I.badRequest(`No use case ${useCaseId} in this session.`, 404);
    const problems = I.removedTableProblems(chosen, I.useCaseTables(useCase), I.primaryTableOf(useCase));
    if (problems.length) throw I.badRequest(problems.join('; '));
    const copied = await copySamples(req, warehouseId, chosen, I.useCaseTables(useCase));
    const verdict = await sourceCheckOf(req, warehouseId, useCase, copied, history);
    if (verdict.refusal) throw verdict.refusal;
    const { spec, warnings: readWarnings, details: readDetails } = await dropUnreadableSources(req, copied, useCase, verdict.reads);
    const policyIssues = await policiedScopeIssues(req, spec, useCase, session);
    if (policyIssues.length) throw I.badRequest(policyIssues.join(' '));
    const kpiIssues = I.implementKpiTargetProblems(raw, I.implementKpiOptions(useCase, history), history);
    if (kpiIssues.length) throw I.badRequest(kpiIssues.join('; '));
    const unknownRecipients = await unknownAlertRecipients(req, spec, history);
    if (unknownRecipients.length) throw I.badRequest(I.alertRecipientsRefusal(unknownRecipients));
    const keyRef = I.resultKeyRef(spec, useCase);
    if (keyRef) {
      const read = req.dbToken
        ? await readColumnTags(req, req.dbToken, warehouseId, [keyRef.split('.').slice(0, 3).join('.')]) : { tags: {} };
      const personal = I.personalKeyOf(spec, useCase, read.tags);
      if (personal) throw I.badRequest(personal);
    }
    const assumptionIssues = I.implementAssumptionProblems(spec, I.implementSettingsModel(history));
    if (assumptionIssues.length) throw I.badRequest(`assumption values are out of range: ${assumptionIssues.join('; ')}`);
    const widgets = I.implementWidgets(history, useCase.genie_instruction || useCase.generate_genie_code_instruction || '');
    const widgetIssues = I.widgetProblems(widgets.widgets, spec.config.widgets);
    if (widgetIssues.length) throw I.badRequest(`widget values are out of range: ${widgetIssues.join('; ')}`);
    if (I.IMPLEMENT_MERGE_OUTPUTS.some((name) => spec.outputs.merge[name])) {
      const targets = await loadMergeTargets(req, warehouseId, catalog, schema, sid, useCaseId, spec.outputs.merge);
      const mergeIssues = I.mergeProblems(spec, targets, I.liveCarriedAssets(history));
      if (mergeIssues.length) throw I.badRequest(mergeIssues.join('; '));
    }
    if (spec?.money?.rate_table) await refuseTableTypes(req, warehouseId, [spec.money.rate_table.table], { unknownType: true });
    const [stalled, tables, empty, unshared, pageSetAside] = await Promise.all([stalledOf(req, history[0]), ownerTableChange(req, warehouseId, history, spec, useCase, person),
      emptyDataWarning(req, warehouseId, spec, useCase, chosenTableScopes(spec.data, parseTableScopeText(session.table_scope).scopes)), newAppReads(req, warehouseId, spec, useCase),
      pageSetAsideOf(req, history, useCaseId)]);
    const plan = I.planSubmission(history, spec, stalled, { requester: person.username, tableChange: tables.change, pageSetAside });
    if (moved) plan.summary.result_table_moved = moved;
    if (tables.change) plan.summary.table_change = tables.change;
    if (tables.error) plan.summary.table_change_error = tables.error;
    const appReadsWarning = I.newAppReadsWarning(unshared);
    const warnings = [asksWarning, ...readWarnings, empty, appReadsWarning, ...scopeIssues.carried.map((p) => `${I.FIRST_RUN_CARRIED}${p}.`)].filter(Boolean);
    const warningDetails = readDetails || [];
    if (unshared.length) {
      plan.summary.app_reads = { tables: unshared.map(({ table, owner }) => ({ table, owner })), grants: [...new Set(unshared.flatMap(({ gaps }) => I.appAccessPermission(gaps).statements))], text: appReadsWarning };
    }
    return { sid, warehouseId, inspire_database, catalog, schema, spec: plan.spec, useCaseId, useCase, session, history, plan, person, warnings, warningDetails };
  }

  function withoutSkippedVibes(spec) {
    const warning = skippedAsksText(spec);
    if (!warning) return { spec, warning: '' };
    const { vibe_previous: previous, ...kept } = withoutSkippedAsks(spec);
    return { spec: String(kept.vibes ?? '').trim() ? { ...kept, ...(previous ? { vibe_previous: previous } : {}) } : kept, warning };
  }

  function unreadableRefusal(message, status, unreadable, { request, permissions } = {}) {
    const err = I.badRequest(message, status);
    err.details = { unreadable, ...(request ? { request } : {}), ...(permissions ? { permissions } : {}) };
    return err;
  }

  // SEC-01 W8: a source with a row filter or column mask must keep the columns that policy reads, or the result cannot carry it.
  async function policiedScopeIssues(req, spec, useCase, session) {
    if (!req.dbToken) return [];
    const scopes = chosenTableScopes(spec.data, parseTableScopeText(session.table_scope).scopes);
    const tables = I.sourceTables(spec, I.useCaseTables(useCase)).filter((t) => !I.resultTableNameError(t, 'tables'));
    // c29_history: the table reads do not depend on each other, so they run together (bounded), and the problems keep the table order.
    const found = await mapLimit(tables, HISTORY_ROW_CONCURRENCY, async (table) => {
      const got = await fetchJsonFor(req)(`/api/2.1/unity-catalog/tables/${encodeURIComponent(table)}`).catch(() => null);
      return got && got.ok ? I.policiedScopeProblems(table, got.data, scopes) : [];
    });
    return found.flat();
  }

  async function refuseUnreadableSources(req, spec, useCase) {
    const refused = await U.runReadRefusal(dbFetch, req, { tables: I.sourceTables(spec, I.useCaseTables(useCase)) });
    if (refused) throw unreadableRefusal(refused.message, refused.status, refused.unreadable, refused);
  }

  async function dropUnreadableSources(req, spec, useCase, reads) {
    const involved = I.useCaseTables(useCase);
    if (!reads.skipped.length) return { spec, warnings: reads.uncheckedWarnings, details: [] };
    const gone = new Set(reads.skipped.map((t) => t.toLowerCase()));
    const picks = I.sourcePicks(spec, involved).filter((p) => gone.has(p.chosen.toLowerCase()));
    let next = spec;
    const notes = [];
    for (const pick of picks) {
      const removed = removeTable(next, pick.original);
      next = removed.spec;
      const what = clearedText(removed.cleared);
      notes.push(what ? `${pick.chosen} (cleared ${what})` : pick.chosen);
    }
    return {
      spec: next,
      warnings: [`Building without ${notes.length === 1 ? 'a table' : `${notes.length} tables`} the App can't read.`, ...reads.uncheckedWarnings],
      details: [`Tables the App can't read: ${I.joinAnd(notes)}`],
    };
  }

  async function newAppReads(req, warehouseId, spec, useCase) {
    if (!spec.outputs.app || spec.outputs.app_access === 'user' || spec.uninstall) return []; // FX-69c: an uninstall never reads or grants on sources
    const tables = I.sourceTables(spec, I.useCaseTables(useCase)).filter((t) => !I.resultTableNameError(t, 'tables'));
    const token = await appTokenOf(req);
    const rows = await Promise.all(tables.map((t) => accessRowsOf(req, token, warehouseId, t)));
    return I.newAppReadsGaps(tables, tables.map((t, i) => (rows[i].length && !I.schemaNotCreated(rows[i]) ? I.accessPlan(t, rows[i]) : { gaps: [] })));
  }

  async function emptyDataWarning(req, warehouseId, spec, useCase, launchScopes = {}) {
    const scope = readinessScope(spec, useCase, launchScopes);
    if (!scope.table || !req.dbToken) return '';
    const countOf = async (table, narrowing) => {
      await refuseTableTypes(req, warehouseId, [table], { unknownType: true });
      const statement = I.readinessStatement(table, narrowing);
      const rows = await sqlRows(req.dbHost, req.dbToken, warehouseId, statement);
      return I.readinessFromRow(rows[0] || {}, statement.columns);
    };
    try {
      const counted = await countOf(scope.table, { columns: scope.columns, filters: scope.filters, window: scope.window });
      if (counted.row_count !== 0) return '';
      return await emptyScopeWarningOf(scope, I.sourceTables(spec, I.useCaseTables(useCase)), (table) => countOf(table, { columns: [], filters: [], window: {} }));
    } catch (err) {
      // A refusal (ours, or the warehouse's access denial) is never downgraded to a warning: it reaches the person as the Permission Required payload (REQ-313).
      if (err && (err.refusal || PM_ERROR.accessDenied(err))) throw err;
      console.warn(`implement row count failed for ${scope.table}: ${err.message || err}`);
      return `go/inspire could not count the rows in ${scope.table}. The build checks the data itself.`;
    }
  }

  app.post('/api/inspire/implement/plan', requireToken, async (req, res) => {
    try {
      const { sid, warehouseId, catalog, schema, useCaseId, plan, warnings, warningDetails } = await prepareSubmission(req);
      const sharing = plan.summary.delete.some((name) => I.IMPLEMENT_MERGE_OUTPUTS.includes(name))
        ? await sharedOf(req, { sid, warehouseId, catalog, schema, useCaseId }) : {};
      res.json({ use_case_id: useCaseId, spec_version: plan.nextVersion, based_on_version: plan.built ? plan.built.spec_version : null,
        summary: plan.summary, unchanged: plan.unchanged, warnings, ...sharing });
    } catch (err) {
      // REQ-C47-CUJ-C-F13: a plan asked while a build of this use case runs answers that run's status; only submit refuses.
      if (err && err.running) return res.json({ ...err.running, running: true, message: err.message });
      sendError(res, err);
    }
  });

  // REQ-1015: the person's own sign-in gives the App's service principal the write the build needs: the Inspire database schema (the version row and
  // the run's steps are written there) and the result table's schema, MODIFY on the table when it already exists under another principal.
  async function grantBuilderWrite(req, warehouseId, table, exists) {
    const token = P.forwardedTokenOf(req);
    const builder = await loadBuilderPrincipal(req);
    const who = builder.applicationId || builder.userName;
    if (!token || !who) return { ran: [], failed: [token ? 'go/inspire could not read who it builds as' : I.IMPLEMENT_GRANT_NO_SIGN_IN] };
    const hub = dbOf(req, splitInspireDatabase);
    const t = I.tableParts(table);
    const sameHub = hub.catalog.toLowerCase() === t.catalog.toLowerCase() && hub.schema.toLowerCase() === t.schema.toLowerCase();
    const statements = [`GRANT ${I.USE_CASE_SCHEMA_BUILDER_PRIVILEGES}, MODIFY ON SCHEMA \`${hub.catalog}\`.\`${hub.schema}\` TO \`${who}\``];
    if (!sameHub) statements.push(I.useCaseSchemaBuilderGrant(t.catalog, t.schema, who));
    if (exists && !sameHub) statements.push(I.grantSql({ privilege: 'MODIFY', level: 'table', object: `\`${t.catalog}\`.\`${t.schema}\`.\`${t.table}\`` }, who));
    return runPersonGrants(req, token, warehouseId, statements.filter(Boolean));
  }

  // REQ-1233: a page added to another go/inspire App (dashboard, Genie Agent) deploys only when the App's principal holds CAN_MANAGE on it, and the
  // principal that made it may be another install's. The person's own sign-in gives it once before the version row is queued; a refused grant is
  // the refusal, word for word, so the build never runs to the last step and fails there.
  async function grantBuilderManage(req, spec) {
    if (spec.uninstall) return;
    const token = P.forwardedTokenOf(req);
    const grants = I.mergeManageGrants(spec, token ? await loadBuilderPrincipal(req) : null);
    const refused = [];
    for (const grant of grants) {
      const got = await jsonOf(dbFetch, req.dbHost, token, grant.path, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(grant.body) });
      if (!got.ok) refused.push(`go/inspire needs CAN_MANAGE on the ${I.IMPLEMENT_MERGE_LABELS[grant.name]} ${grant.id} to add this use case to it. Your sign-in could not grant it: ${(got.data && (got.data.message || got.data.error || got.data.raw)) || `HTTP ${got.status}`}`);
    }
    if (refused.length) throw I.badRequest(refused.join('; '), 403);
  }

  async function outputBeforeBuild(req, warehouseId, planned, useCaseId) {
    if (!planned.config.result_table) return { spec: planned, warnings: [] };
    let output;
    let moved = null;
    const checkOutputOnce = () => checkManagedOutput(req, warehouseId, planned.config.result_table, useCaseId, Boolean(planned.outputs && planned.outputs.app));
    let refusedGrants = [];
    try {
      ({ output, moved } = await checkOutputOnce());
      // REQ-1015: an App installed after the table (or the hub schema) was made holds no write on it. The person's own sign-in gives the
      // App that write once, then the check runs again; a refused grant stays in the refusal word for word, so the submit never goes quiet.
      if (!output.write.ok && !planned.uninstall) {
        const granted = await grantBuilderWrite(req, warehouseId, planned.config.result_table, output.exists);
        refusedGrants = granted.failed;
        if (granted.ran.length) ({ output, moved } = await checkOutputOnce());
      }
    } catch (err) {
      if ((err.statusCode && err.statusCode < 500) || I.isReadDenied(err.message) || PM_ERROR.accessDenied(err)) throw err;
      console.warn(`implement output check failed for ${planned.config.result_table}: ${err.message || err}`);
      return { spec: planned, warnings: [`go/inspire could not check the result table: ${err.message || err}. The build checks it again.`] };
    }
    if (!output.ok) {
      const why = output.write.ok ? output.safety.detail : output.write.detail;
      throw I.badRequest(refusedGrants.length && !output.write.ok ? `${why}. Your sign-in could not grant it: ${refusedGrants.join('; ')}` : why, 403);
    }
    const target = moved ? I.withResultTable(planned, moved.to) : planned;
    if (output.grant.ok || !planned.sharing.principals.length) return { spec: target, warnings: [], moved };
    const who = 'it';
    return {
      moved,
      spec: { ...target, sharing: { ...target.sharing, principals: [] } },
      warnings: [`Built without sharing: ${output.grant.detail}. Share ${output.table} once ${who} can.`],
    };
  }

  // REQ-593: the person grants the one Inspire builder SELECT on each use case table with their own token; a table they cannot grant is
  // returned with its owner, to be requested, and the build waits for it. The builder id is written into the App env by the installer.
  async function builderIdentity(req, token, builder) {
    return AR.builderIdentity(accessRequestCall(req, token), builder);
  }

  async function builderGrants(req, warehouseId, builder, tables) {
    const token = P.forwardedTokenOf(req);
    const pending = await mapLimit(tables, HISTORY_ROW_CONCURRENCY, async (table) => {
      // REQ-456, REQ-458: SELECT opens nothing without USE CATALOG and USE SCHEMA, so the builder gets both first; a refused USE grant
      // is the person's to leave (account users may already hold it), only the SELECT decides the wait.
      const t = I.tableParts(table);
      const [useCatalog, useSchema] = [['USE CATALOG', 'catalog', t.catalog], ['USE SCHEMA', 'schema', `${t.catalog}.${t.schema}`]];
      const grants = [useCatalog, useSchema, ['SELECT', 'table', table]].map(([privilege, level, object]) => I.grantSql({ privilege, level, object }, builder));
      const failed = token ? (await runPersonGrants(req, token, warehouseId, grants)).failed.filter((f) => f.startsWith(grants[2])) : ['no sign-in'];
      if (!failed.length) return null;
      const rows = await accessRowsOf(req, await appTokenOf(req), warehouseId, table).catch(() => []);
      return { table, owner: (I.accessPlan(table, rows).gaps[0] || {}).owner || '' };
    });
    return pending.filter(Boolean);
  }

  async function startVersion(req, { sid, warehouseId, inspire_database, catalog, schema, spec: planned, useCaseId, useCase, session, plan, person, warnings: noted = [], warningDetails = [], rebuildAsIs = false }) {
    if (!rebuildAsIs) I.refuseUnchanged(plan);
    const { spec, warnings: outputWarnings, moved } = await outputBeforeBuild(req, warehouseId, planned, useCaseId);
    if (moved) plan.summary.result_table_moved = moved;
    await grantBuilderManage(req, spec);
    const warnings = [...noted, ...outputWarnings];
    // REQ-389: the build reads the scope the person chose on the Data step, not always the Discover run's scope.
    const sessionParams = withChosenTableScope(notebookParamsFromSessionForGenerateRun(session, sid), spec.data);
    const params = I.implementJobParams(sessionParams, useCaseId, plan.nextVersion, ownServicePrincipalId());
    const token = req.dbToken;
    // Only a rate-table read needs a credential; a build with typed or no rates never asks for one. The read is the App's (REQ-418).
    const runSql = async (sql, parameters = null) => {
      if (!token) throw I.badRequest('go/inspire has no credential for its App to read the rate table with. Reload the App and try again.');
      return sqlResultToObjects(await executeSql(req.dbHost, token, warehouseOf(req), sql, parameters,
        { rowLimit: 500, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '10s' }));
    };
    const scopes = await launchScopesOf(req, warehouseId, spec.data?.table_scope);
    Object.assign(params, await JC.implementCurrencyParams(spec?.money, { runSql, scopes }));
    if (!params['02_inspire_database']) params['02_inspire_database'] = inspire_database;
    if (!sessionParams['01_uc_metadata']) {
      const err = new Error('This run has no saved data sources, so go/inspire cannot rebuild it. Start a new run from Start to get them.');
      err.statusCode = 400;
      throw err;
    }
    const builder = String(process.env.INSPIRE_BUILDER_SP_ID || '').trim();
    if (builder && !spec.uninstall) {
      const waiting = await builderGrants(req, warehouseId, builder, I.sourceTables(spec, I.useCaseTables(useCase)).filter((t) => !I.resultTableNameError(t, 'tables')));
      if (waiting.length) return { session_id: sid, use_case_id: useCaseId, waiting_for_access: true, status: 'waiting for access', tables: waiting, warnings: [...noted, ...outputWarnings] };
    }
    const createdBy = person.username;
    const table = I.implementTableName(catalog, schema);
    await ensureImplementTable(req.dbHost, req.dbToken, warehouseId, table);
    const insert = I.implementInsertStatement(table, {
      sessionId: sid,
      useCaseId,
      specVersion: plan.nextVersion,
      basedOnVersion: spec.based_on_version == null ? (plan.built ? plan.built.spec_version : null) : spec.based_on_version,
      spec,
      createdBy,
      statusMessage: 'queued',
      changeClasses: plan.summary.classes,
      useCaseName: spec.use_case_name,
      warehouseId,
    });
    await executeSql(req.dbHost, req.dbToken, warehouseId, insert.sql, insert.parameters);

    const version = { sessionId: sid, useCaseId, specVersion: plan.nextVersion };
    let out;
    try {
      out = await triggerInspireNotebookJob(req.dbHost, req.dbToken, {
        params,
        scopePicks: sessionParams['01_uc_metadata'],
        notebook_path: req.body?.notebook_path,
        cluster_id: req.body?.cluster_id,
        jobType: 'implement',
        asker: req,
        jobName: I.implementJobName(useCaseId, spec.use_case_name, plan.nextVersion),
        useCaseIds: [useCaseId],
        useCaseName: spec.use_case_name,
        launchedBy: createdBy,
        runAs: builder,
      });
    } catch (err) {
      const failed = I.implementStartFailedStatement(table, { ...version, message: `the MVP run could not start: ${err.message}` });
      try {
        await executeSql(req.dbHost, req.dbToken, warehouseId, failed.sql, failed.parameters);
      } catch (e) {
        console.warn(`implement start-failure write failed: ${e.message}`);
      }
      throw err;
    }
    const started = I.implementRunStartedStatement(table, { ...version, runId: out.run_id, message: I.IMPLEMENT_RUN_STARTED_MESSAGE });
    try {
      await executeSql(req.dbHost, req.dbToken, warehouseId, started.sql, started.parameters);
    } catch (e) {
      console.warn(`implement run id write failed: ${e.message}`);
    }
    return {
      session_id: sid,
      use_case_id: useCaseId,
      spec_version: plan.nextVersion,
      summary: plan.summary,
      ...out,
      warnings: [...warnings, ...(out.warnings || [])],
      ...(warningDetails.length || out.warning_details ? { warning_details: [...warningDetails, ...(out.warning_details || [])] } : {}),
    };
  }

  const buildGuard = createGenieJobGuard();
  const BUILD_STARTING = 'Another tab or click is already starting a build of this use case, so go/inspire did not start a second one. Open Build in a moment to follow it';

  async function oneBuildAtATime(req, run) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const key = [catalog, schema, sessionIdOf(req), I.validateImplementSpec(req.body?.spec || req.body).spec.use_case_id].join('|');
    if (!(await buildGuard.claim(key, () => null)).ok) throw I.badRequest(BUILD_STARTING, 409);
    try {
      return await run();
    } finally {
      buildGuard.failed(key);
    }
  }

  app.post('/api/inspire/implement/submit', requireToken, LB.answered('implement-submit', async (req, res) => {
    try {
      res.json(await oneBuildAtATime(req, async () => {
        const prepared = await prepareSubmission(req);
        if (GC.needsGenieCode(prepared.spec)) await requireGenieCode(req);
        const started = await startVersion(req, { ...prepared, rebuildAsIs: req.body?.rebuild_as_is === true });
        if (prepared.spec.uninstall && req.body?.uninstall_shared === true) started.shared_uninstalls = await uninstallSharingUseCases(req, prepared);
        return started;
      }));
    } catch (err) {
      sendError(res, err);
    }
  }, undefined, { joinOnlyTold: true }));

  // REQ-802: the one place an Uninstall version is queued from a use case's newest built version (REQ-460 holders and the bulk Uninstall use it).
  // Returns null when the use case has nothing built.
  // REQ-1469: Uninstall All cannot also vibe, retry, roll back or remove a kept version (the validator refuses it), so the actions the built version
  // itself carried (its vibe, its retried outputs, its roll back) are not copied into the Uninstall version.
  const VERSION_ACTION_FIELDS = ['vibes', 'vibe_previous', 'retry_outputs', 'retry_asks', 'rollback_outputs', 'remove_kept'];
  const withoutVersionActions = (spec) => Object.fromEntries(Object.entries(spec || {}).filter(([key]) => !VERSION_ACTION_FIELDS.includes(key)));

  async function queueUninstall(req, { warehouseId, catalog, schema }, sessionId, useCaseId) {
    const built = I.previousBuilt(await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sessionId, useCaseId));
    if (!built) return null;
    const sub = Object.create(req);
    Object.defineProperties(sub, {
      query: { value: { ...req.query, session_id: sessionId, use_case_id: useCaseId } },
      body: { value: { inspire_database: q(req, 'inspire_database'), warehouse_id: warehouseId,
        spec: { ...withoutVersionActions(built.spec_json), uninstall: true, based_on_version: built.spec_version } } },
    });
    const got = await oneBuildAtATime(sub, async () => startVersion(sub, await prepareSubmission(sub)));
    return { session_id: sessionId, use_case_id: useCaseId, spec_version: got.spec_version };
  }

  // REQ-802: what the bulk Uninstall confirm shows: which ticked use cases have a built App, and the unticked use cases that share it (REQ-460).
  app.post('/api/inspire/implement/uninstall-plan', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const ids = [...new Set((Array.isArray(req.body?.use_case_ids) ? req.body.use_case_ids : []).map((id) => I.validateUseCaseId(id)))];
      const items = [];
      const shared = new Map();
      for (const useCaseId of ids) {
        const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
        if (!I.previousBuilt(history)) { items.push({ use_case_id: useCaseId, built: false }); continue; }
        items.push({ use_case_id: useCaseId, built: true });
        const got = await sharedOf(req, { sid, warehouseId, catalog, schema, useCaseId });
        if (got.shared_error) throw I.badRequest(`go/inspire could not check which use cases share this App, so it did not list them: ${got.shared_error}`, 502);
        for (const name of I.IMPLEMENT_MERGE_OUTPUTS) {
          for (const h of (got.shared && got.shared[name] && got.shared[name].use_cases) || []) shared.set(`${h.session_id}|${h.use_case_id}`, h);
        }
      }
      const picked = new Set(ids.map((id) => `${sid}|${id}`));
      res.json({ items, shared: [...shared.values()].filter((h) => !picked.has(`${h.session_id}|${h.use_case_id}`)) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-802: the bulk Uninstall calls this once per row (bounded in the page), so one failure never stops the others.
  app.post('/api/inspire/implement/uninstall-one', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const got = await queueUninstall(req, { warehouseId: warehouseOf(req), ...dbOf(req, splitInspireDatabase) }, sid, I.validateUseCaseId(q(req, 'use_case_id')));
      if (!got) throw I.badRequest('go/inspire has built nothing for this use case yet, so there is nothing to uninstall');
      res.json(got);
    } catch (err) {
      sendError(res, err);
    }
  });

  // REQ-460: the person agreed that uninstalling this use case also uninstalls the use cases that share its App, so each gets its own uninstall version.
  // A holder that cannot be queued is reported on its own line; it never undoes the uninstall that already started.
  async function uninstallSharingUseCases(req, { sid, warehouseId, catalog, schema, useCaseId }) {
    const { shared, shared_error: sharedError } = await sharedOf(req, { sid, warehouseId, catalog, schema, useCaseId });
    if (sharedError) throw I.badRequest(`go/inspire could not check which use cases share this App, so it did not uninstall them: ${sharedError}`, 502);
    const holders = new Map();
    for (const name of I.IMPLEMENT_MERGE_OUTPUTS) {
      for (const h of (shared && shared[name] && shared[name].use_cases) || []) holders.set(`${h.session_id}|${h.use_case_id}`, h);
    }
    const results = [];
    for (const h of holders.values()) {
      try {
        const got = await queueUninstall(req, { warehouseId, catalog, schema }, h.session_id, h.use_case_id);
        if (got) results.push(got);
      } catch (err) {
        results.push({ session_id: h.session_id, use_case_id: h.use_case_id, error: err.message });
      }
    }
    return results;
  }

  async function loadStatus(req) {
    const sid = sessionIdOf(req);
    const warehouseId = warehouseOf(req);
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
    const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
    const stepTable = `\`${catalog}\`.\`${schema}\`.\`__inspire_step\``;
    const stepStmt = stepsStatement(stepTable, sid, q(req, 'since') || (history[0] && history[0].created_at) || '', undefined, { stage: I.IMPLEMENT_OPERATION, forms: storedForms(useCaseId).filter(Boolean) });
    let steps = [];
    try {
      steps = I.filterImplementSteps(await sqlRows(req.dbHost, req.dbToken, warehouseId, stepStmt), useCaseId);
    } catch (err) {
      if (!isMissingTableError(err)) throw err;
    }
    const session = await loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid).catch(() => null);
    const runLog = I.liveLogPath(`${catalog}.${schema}`, session?.business_name, sid, history[0] && history[0].implement_run_id);
    const sessionLog = I.liveLogPath(`${catalog}.${schema}`, session?.business_name, sid);
    let logPath = runLog;
    let feed = [];
    const readLog = (path) => jsonOf(dbFetch, req.dbHost, req.dbToken, fsApiPath('files', path)).catch((err) => {
      console.warn(`[implement] live log read ended early, the feed keeps its last messages: ${path}: ${err.message}`);
      return { ok: false, status: 0, data: {} };
    });
    if (runLog) {
      let got = await readLog(runLog);
      if (!got.ok && got.status === 404 && runLog !== sessionLog) {
        logPath = sessionLog;
        got = await readLog(sessionLog);
      }
      if (got.ok) {
        const text = typeof got.data === 'string' ? got.data : (got.data.raw || '');
        feed = I.genieFeed(text, useCaseId, history[0] && history[0].created_at);
      }
    }
    const appName = I.liveCarriedAssets(history).app;
    const jobId = int64Id((history.find((r) => r.job_id) || {}).job_id);
    const held = history[0] && history[0].status === I.IMPLEMENT_VIBE_NOT_MET ? history[0].spec_version : null;
    const appUpdate = history[0] ? I.appShellUpdate(history, buildStamp()) : null;
    const builtBy = I.implementBuildRunId(history[0]) || (I.IMPLEMENT_ACTIVE_STATUSES.includes(history[0]?.status) || q(req, 'run_link') === '1' ? (/^\d{1,19}$/.test(String(history[0]?.implement_run_id || '')) ? String(history[0].implement_run_id) : '') : '');
    const uninstallRun = I.uninstallRunId(history[0]);
    // The fifth entry is the latest-runs read (kept for its side effects); the sixth is the build run, which names the link to follow; the seventh is the uninstall run.
    const [appInfo, runInfo, stalled, person, , buildRun, uninstallRunInfo, pageSetAside] = await Promise.all([
      appName ? jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.0/apps/${encodeURIComponent(appName)}`) : null,
      jobId ? jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/runs/list?job_id=${jobId}&limit=10`) : null,
      stalledOf(req, history[0]),
      held == null && !appUpdate ? null : personOf(req),
      latestRunsOf(req, warehouseId, [history[0]], () => history),
      builtBy ? jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${builtBy}`).catch(() => null) : null,
      uninstallRun ? jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get?run_id=${uninstallRun}`).catch(() => null) : null,
      pageSetAsideOf(req, history, useCaseId),
    ]);
    if (history[0]) {
      history[0].app_update = appUpdate && !I.appShellUpdateRefusal(history, { rollback_outputs: { app: appUpdate.version } }, person.username) ? appUpdate : null;
    }
    // REQ-354 follow-up: once the Uninstall all run is TERMINATED, its own build job is deleted; a refusal is the one line on the card.
    const selfJob = history[0] && uninstallRun ? await I.settleUninstallRunJob({
      row: history[0],
      run: uninstallRunInfo && uninstallRunInfo.ok ? uninstallRunInfo.data : null,
      remove: async (jobId) => jsonOf(dbFetch, req.dbHost, req.dbToken, '/api/2.2/jobs/delete',
        { method: 'POST', body: jsonWithInt64Ids({ job_id: jobId }, ['job_id']) }),
      cache: uninstallJobCache,
    }) : null;
    if (selfJob && selfJob.message) history[0].status_message = selfJob.message;
    const listedNone = runInfo && runInfo.ok && !(Array.isArray(runInfo.data && runInfo.data.runs) && runInfo.data.runs.length);
    const jobInfo = listedNone ? await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/get?job_id=${jobId}`) : null;
    // REQ-618: the Report issue read (not the poll) adds the failed task's own error and trace.
    const failedTask = req.path.endsWith('/diagnostics') && buildRun && buildRun.ok ? (buildRun.data.tasks || []).find((t) => /FAIL/i.test(t.state?.result_state)) : null;
    const taskOut = failedTask ? await jsonOf(dbFetch, req.dbHost, req.dbToken, `/api/2.1/jobs/runs/get-output?run_id=${encodeURIComponent(failedTask.run_id)}`).catch(() => null) : null;
    const body = {
      latest: history[0] || null,
      stalled,
      ...(taskOut && taskOut.ok ? { run_error: { message: String(taskOut.data.error || ''), trace: String(taskOut.data.error_trace || '') } } : {}),
      build_run_url: (stalled && stalled.run_url) || (buildRun && buildRun.ok && String(buildRun.data?.run_page_url || '')) || (/^\d{1,19}$/.test(String(history[0]?.implement_run_id || '')) ? databricksJobRunUrl(req.dbHost, int64Id(history[0].job_id), history[0].implement_run_id) : null),
      history,
      steps,
      log_path: logPath,
      feed,
      rerun_widgets: I.rerunWidgets(history),
      app_status: I.appStatusFrom(appInfo, { useCaseId, sessionId: sid, history }),
      page_set_aside: pageSetAside,
      runs: I.jobRunsFrom(runInfo, jobInfo),
    };
    return { body, context: { host: req.dbHost, catalog, schema, business: session?.business_name || '', useCaseId } };
  }

  app.get('/api/inspire/implement/status', requireToken, async (req, res) => {
    try {
      res.json((await loadStatus(req)).body);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/diagnostics', requireToken, async (req, res) => {
    try {
      const { body, context } = await loadStatus(req);
      res.json(await D.buildDiagnostics(body, { ...context, stamp: buildStamp() }));
    } catch (err) {
      sendError(res, err);
    }
  });

  async function loadRunPages(req, warehouseId, catalog, schema) {
    const table = I.implementTableName(catalog, schema);
    const rows = await implementRows(req.dbHost, req.dbToken, warehouseId, table, (existing) => I.implementRegistryStatement(table, existing));
    const sessions = [...new Set(I.runPages(rows).map((p) => p.session_id).map(int64Id).filter(Boolean))].slice(0, I.IMPLEMENT_SCOPE_SESSION_CAP);
    const scope = sessions.length
      ? await sqlRows(req.dbHost, req.dbToken, warehouseId, I.useCaseScopeStatement(catalog, schema, sessions))
        .catch((err) => { if (isMissingTableError(err) || I.isMissingColumnError(err)) return []; throw err; })
      : [];
    const names = sessions.length
      ? await sqlRows(req.dbHost, req.dbToken, warehouseId, I.useCaseUserNamesStatement(catalog, schema, sessions))
        .catch((err) => { if (isMissingTableError(err) || I.isMissingColumnError(err)) return []; throw err; })
      : [];
    return I.runPages(rows, scope, buildStamp(), names);
  }

  const runContext = (req, warehouseId, catalog, schema) => ({ key: `${req.dbHost}|${catalog}.${schema}`, warehouseId, catalog, schema });

  if (hostedRun) {
    hostedRun.useReader(async (req, ctx) => {
      let at = ctx;
      if (!at) {
        const defaults = runDefaults() || {};
        const parsed = splitInspireDatabase(String(defaults.inspireDatabase || ''));
        if (!parsed || !defaults.warehouseId) return null;
        at = runContext(req, defaults.warehouseId, parsed.catalog, parsed.schema);
      }
      const pages = await loadRunPages(req, at.warehouseId, at.catalog, at.schema);
      return { entries: I.runPagesServed(pages), ctx: at };
    });
  }

  app.get('/api/run/pages', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      // SEC-01 (c23): hosted pages come only from the default Inspire database. A record planted in any other database is neither read nor registered.
      const home = splitInspireDatabase(String((runDefaults() || {}).inspireDatabase || ''));
      if (!home || home.catalog.toLowerCase() !== catalog.toLowerCase() || home.schema.toLowerCase() !== schema.toLowerCase()) {
        return res.json({ pages: [], user_authorization: Boolean(P.forwardedTokenOf(req)) });
      }
      const [listed, person] = await Promise.all([loadRunPages(req, warehouseId, catalog, schema), personOf(req)]);
      // SEC-02 (F6b): only the pages of the sessions the person may see are listed or remembered as listed.
      const seen = await visibleIds(req, listed.map((p) => int64Id(p.session_id)).filter(Boolean));
      const pages = listed.filter((p) => seen.has(String(int64Id(p.session_id))));
      if (hostedRun) hostedRun.setListed(I.runPagesServed(pages), runContext(req, warehouseId, catalog, schema));
      const forwarded = Boolean(P.forwardedTokenOf(req));
      res.json({
        pages: I.runPagesView(pages, { who: person.username, stateOf: hostedRun ? hostedRun.stateOf : null }),
        user_authorization: forwarded,
        ...(forwarded ? {} : { user_authorization_note: HOSTED_NO_TOKEN }),
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  async function optionalRows(req, warehouseId, statement) {
    try {
      return await sqlRows(req.dbHost, req.dbToken, warehouseId, statement);
    } catch (err) {
      if (isMissingTableError(err)) return [];
      throw err;
    }
  }

  app.get('/api/inspire/implement/money', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const asked = I.validateUseCaseId(q(req, 'use_case_id'));
      const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, asked);
      const table = String(history[0]?.spec_json?.config?.result_table || '').trim();
      if (!table) return res.json({ run: null, model: null, history: [], result_table: '' });
      const withheld = moneyWithheld(history[0], table);
      if (withheld) return res.json({ run: null, model: null, history: [], result_table: table, withheld });
      // REQ-569: the run tables hold the id the build saved; the edits are read by the form that found the summary.
      const found = await eitherIdFound(savedIdOf(history, asked), (id) => optionalRows(req, warehouseId, moneyStatements(table, id).summary));
      const summary = found.rows[0] || null;
      const edits = summary && summary.value_assumptions ? await optionalRows(req, warehouseId, moneyStatements(table, found.id).edits) : [];
      return res.json({ ...moneyView(summary, edits), result_table: table });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // REQ-427: the read uses the App's identity (REQ-418), so a person's own grants never change what a use case row shows. The asset flags
  // come from the tracking table alone (REQ-459: no DBU read).
  async function usecaseRows(req) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    return { rows: await appRecordOf(req, warehouseOf(req), catalog, schema, sessionIdOf(req), null) };
  }

  app.get('/api/inspire/implement/usecase-assets', requireToken, async (req, res) => {
    try {
      const { rows } = await usecaseRows(req);
      res.set('Cache-Control', 'no-store').json({ use_cases: UA.assetFlagsView(rows) });
    } catch (err) {
      sendError(res, err);
    }
  });

  async function feedbackContext(req) {
    const sid = sessionIdOf(req);
    const warehouseId = warehouseOf(req);
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const asked = I.validateUseCaseId(q(req, 'use_case_id'));
    const [history, person] = await Promise.all([loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, asked), personOf(req)]);
    const useCaseId = savedIdOf(history, asked); // REQ-569: the issue tables and the App's own table name hold the saved id
    const table = String(history[0]?.spec_json?.config?.result_table || '').trim();
    const appTable = FB.appFeedbackTable({ database: `${catalog}.${schema}`, appName: I.liveAppOf(history)?.name, useCaseId });
    const before = I.previousBuilt(history);
    const refused = before ? I.implementSettingsOwnerRefusal(before, person.username) : { status: 409, message: I.IMPLEMENT_SETTINGS_NOT_BUILT };
    return { sid, warehouseId, catalog, schema, useCaseId, history, person, table, appTable, before, refused };
  }

  function feedbackTables(ctx) {
    return ctx.table ? [FB.feedbackTable(ctx.table), ctx.appTable] : [ctx.appTable];
  }

  function feedbackOwnerOnly(ctx) {
    if (ctx.refused) throw I.badRequest(ctx.refused.message, ctx.refused.status);
  }

  async function feedbackLists(req, ctx, statementOf) {
    // c29_history: the feedback tables are read together; a missing table is skipped and the others keep their order.
    const got = await Promise.all(feedbackTables(ctx).map(async (table) => {
      try {
        return await eitherIdRows(ctx.useCaseId, (id) => sqlRows(req.dbHost, req.dbToken, ctx.warehouseId, statementOf(table, id)));
      } catch (err) {
        if (!isMissingTableError(err)) throw err;
        return null;
      }
    }));
    const lists = got.filter((list) => list !== null);
    return { lists, missing: lists.length === 0 };
  }

  app.get('/api/inspire/implement/feedback', requireToken, async (req, res) => {
    try {
      const ctx = await feedbackContext(req);
      const owner = { editable: !ctx.refused, why: ctx.refused ? ctx.refused.message : '' };
      const { lists, missing } = await feedbackLists(req, ctx, (t, id) => FB.feedbackListStatement(t, id));
      return res.json({ ...FB.feedbackView(FB.feedbackRowsAcross(lists), owner), result_table: ctx.table || '', missing });
    } catch (err) {
      return sendError(res, err);
    }
  });

  async function oneFeedback(req, ctx, id) {
    for (const table of feedbackTables(ctx)) {
      try {
        const found = await eitherIdFound(ctx.useCaseId, (uc) => sqlRows(req.dbHost, req.dbToken, ctx.warehouseId, FB.feedbackOneStatement(table, uc, id)));
        if (found.rows[0]) return { row: found.rows[0], table, useCaseId: found.id };
      } catch (err) {
        if (!isMissingTableError(err)) throw err;
      }
    }
    throw I.badRequest(`No reported issue ${id} for ${ctx.useCaseId}.`, 404);
  }

  app.post('/api/inspire/implement/feedback/status', requireToken, async (req, res) => {
    try {
      const change = FB.feedbackStatusChange(req.body);
      const ctx = await feedbackContext(req);
      feedbackOwnerOnly(ctx);
      const { table, useCaseId } = await oneFeedback(req, ctx, change.feedback_id);
      await sqlRows(req.dbHost, req.dbToken, ctx.warehouseId, FB.feedbackStatusStatement(table, useCaseId, change, ctx.person.username));
      const { lists } = await feedbackLists(req, ctx, (t, id) => FB.feedbackListStatement(t, id));
      return res.json({ ...FB.feedbackView(FB.feedbackRowsAcross(lists), { editable: true }), result_table: ctx.table || '', missing: false,
        changed: change.feedback_id });
    } catch (err) {
      return sendError(res, err);
    }
  });

  async function feedbackPage(req, ctx) {
    const target = I.implementSettingsTarget(ctx.history, ctx.useCaseId);
    if (!target || !I.implementAppUrlOk(target.url) || !P.forwardedTokenOf(req)) return null;
    try {
      const got = await callApp(req, target, 'GET', '/api/app');
      return got.ok ? (got.data.pages || []).find((p) => p && p.id === target.page) || null : null;
    } catch (err) {
      console.warn(`implement: the App page of ${ctx.useCaseId} could not be read for a vibe draft: ${err.message}`);
      return null;
    }
  }

  // REQ-422: (method, path, body) over the user's token, for invokeChatModel (it retries a refused databricks- name on its model service).
  const chatCall = (req, token) => (method, path, body) => jsonOf(dbFetch, req.dbHost, token, path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  // REQ-475: the first chat model the App can call (a ready serving endpoint, else a Unity Gateway model); a refusal says why none is.
  async function appModelOf(req, token, spec, cannot) {
    const got = await appChatModels(chatCall(req, token), spec);
    if (got.names.length) return got.names[0];
    if (!got.listed.ok) throw I.badRequest(`go/inspire could not list the serving endpoints as the App: ${got.listed.data.message || got.listed.data.error || `HTTP ${got.listed.status}`}`, got.listed.status);
    // The refusal keeps its grant words; the empty answer keeps the wording the vibe and describe routes always gave, now naming the gateway.
    const empty = got.reason.startsWith('No chat model');
    throw I.badRequest(empty ? `no chat model the App can use is ready on this workspace, as a serving endpoint or through the AI Gateway, so go/inspire cannot ${cannot}` : `${got.reason} go/inspire cannot ${cannot}`, 409);
  }

  app.post('/api/inspire/implement/feedback/vibe', requireToken, async (req, res) => {
    try {
      const id = FB.feedbackId(req.body?.feedback_id);
      const ctx = await feedbackContext(req);
      feedbackOwnerOnly(ctx);
      const token = appReadToken(req);
      const { row: feedback } = await oneFeedback(req, ctx, id);
      const spec = ctx.before.spec_json || {};
      const endpoint = await appModelOf(req, token, spec, 'draft a vibe; write the vibe by hand');
      const [useCase, page] = await Promise.all([
        loadUseCase(req.dbHost, req.dbToken, ctx.warehouseId, ctx.catalog, ctx.schema, ctx.sid, ctx.useCaseId).catch(() => null),
        feedbackPage(req, ctx),
      ]);
      const statuses = Object.fromEntries(Object.entries(ctx.before.asset_status || {}).map(([k, v]) => [k, v && typeof v === 'object' ? v.state || v.status || '' : v]));
      const messages = FB.vibePrompt({ useCaseId: ctx.useCaseId, useCase, page, vibes: specVibeAsks(spec), statuses, feedback });
      const got = await invokeChatModel(chatCall(req, token), endpoint, { messages, max_tokens: FB.JSON_ANSWER_MAX_TOKENS });
      if (!got.ok) throw I.badRequest(`the model ${endpoint} did not answer: ${got.data.message || got.data.error || `HTTP ${got.status}`}`, 502);
      return res.json({ ...FB.vibeDraftOf(got.data), feedback_id: id, model: endpoint });
    } catch (err) {
      return sendError(res, err);
    }
  });

  const appFetch = deps.appFetch || fetch;

  async function settingsContext(req) {
    const sid = sessionIdOf(req);
    const warehouseId = warehouseOf(req);
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
    const [history, useCase] = await Promise.all([loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId),
      loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId)]);
    const target = I.implementSettingsTarget(history, useCaseId);
    const built = history.some((row) => I.IMPLEMENT_DONE_STATUSES.includes(row.status));
    const refusal = !built ? [409, I.IMPLEMENT_SETTINGS_NOT_BUILT] : !target ? [409, I.IMPLEMENT_SETTINGS_NO_APP]
      : !I.implementAppUrlOk(target.url) ? [409, I.IMPLEMENT_SETTINGS_NOT_APP_URL] : !P.forwardedTokenOf(req) ? [401, I.IMPLEMENT_SETTINGS_NO_SIGN_IN] : null;
    return { history, built, useCase, target: target && I.implementAppUrlOk(target.url) ? target : null, refusal };
  }

  async function callApp(req, target, method, path, body) {
    const notRun = P.appCallNotRun(req, method, path);
    if (notRun) return { status: 403, ok: false, data: { error: notRun } };
    const resp = await appFetch(`${target.url}${path}`, {
      method,
      headers: { Authorization: `Bearer ${P.forwardedTokenOf(req)}`, Accept: 'application/json', ...P.noPersonGrantsHeaders(req), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await resp.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text.slice(0, 500) };
    }
    return { status: resp.status, ok: resp.ok, data: data && typeof data === 'object' ? data : { error: String(data) } };
  }

  app.get('/api/inspire/implement/settings', requireToken, async (req, res) => {
    try {
      const { history, built, target, refusal } = await settingsContext(req);
      const recorded = (why) => res.json({ source: 'recorded', settings: built ? I.implementSettingsRecorded(history) : [], history: [], editable: false,
        can_run: false, why, app: target });
      if (refusal) return recorded(refusal[1]);
      let got;
      try {
        got = await callApp(req, target, 'GET', `/api/settings?page=${encodeURIComponent(target.page)}`);
      } catch (err) {
        if (PM_ERROR.accessDenied(err)) throw err;
        return recorded(`The App\u2019s settings could not be read: ${err.message}`);
      }
      if (!got.ok) return recorded(String(got.data.error || `The App answered ${got.status} for its settings`));
      const view = got.data;
      return res.json({ source: 'app', settings: I.implementAppSettings(view.settings, history), history: Array.isArray(view.history) ? view.history : [],
        editable: view.editable === true, can_run: view.can_run === true, why: String(view.why || ''), app: target });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.get('/api/inspire/implement/runs', requireToken, async (req, res) => {
    try {
      const { target, refusal } = await settingsContext(req);
      const none = (why) => res.json({ runs: [], why });
      if (refusal) return none(refusal[1]);
      let got;
      try {
        got = await callApp(req, target, 'GET', `/api/runs?page=${encodeURIComponent(target.page)}`);
      } catch (err) {
        if (PM_ERROR.accessDenied(err)) throw err;
        return none(`The App\u2019s runs could not be read: ${err.message}`);
      }
      if (!got.ok) return none(String(got.data.error || `The App answered ${got.status} for its runs`));
      return res.json({ runs: Array.isArray(got.data.runs) ? got.data.runs.slice(0, 2) : [], why: '' });
    } catch (err) {
      return sendError(res, err);
    }
  });

  const settingsAction = (action, keys) => async (req, res) => {
    try {
      const sent = req.body || {};
      const custom = keys.includes('name') ? I.customSqlProblem(sent.name, sent.value) : '';
      if (custom) return res.status(400).json({ error: custom });
      const { history, target, refusal, useCase } = await settingsContext(req);
      if (refusal) return res.status(refusal[0]).json({ error: refusal[1] });
      // REQ-193: a family C use case fits one model, so a column Grouping is refused on save, before the App is asked.
      const oneModel = sent.name === GR.GROUP_BY && GR.fitsOneModel(useCase && useCase.analytics_technique, useCase && useCase.use_case_kind);
      const refused = oneModel ? GR.oneModelProblem(sent.value, true) : '';
      if (refused) return res.status(400).json({ error: refused });
      // REQ-1482: a run starts from the saved Grouping, so a column saved before the use case was known to fit one model is refused here with the
      // same reason, before a notebook is started that would reject it.
      if (action === 'run' && GR.fitsOneModel(useCase && useCase.analytics_technique, useCase && useCase.use_case_kind)) {
        const held = await callApp(req, target, 'GET', `/api/settings?page=${encodeURIComponent(target.page)}`).catch(() => null);
        const saved = held && held.ok && Array.isArray(held.data.settings) ? held.data.settings.find((s) => s && s.name === GR.GROUP_BY) : null;
        const problem = saved ? GR.oneModelProblem(saved.value, true) : '';
        if (problem) return res.status(400).json({ error: problem });
      }
      const body = { page: target.page, ...Object.fromEntries(keys.filter((key) => sent[key] !== undefined).map((key) => [key, sent[key]])) };
      let got;
      try {
        got = await callApp(req, target, 'POST', `/api/settings/${action}`, body);
      } catch (err) {
        return PM_ERROR.sendFailure(res, 502, `The App could not be reached: ${err.message}`);
      }
      const view = got.data && Array.isArray(got.data.settings) ? { ...got.data, settings: I.implementAppSettings(got.data.settings, history) } : got.data;
      return res.status(got.status).json(view);
    } catch (err) {
      return sendError(res, err);
    }
  };
  app.post('/api/inspire/implement/settings/preview', requireToken, settingsAction('preview', ['name', 'value']));
  app.post('/api/inspire/implement/settings/save', requireToken, settingsAction('save', ['name', 'value', 'was', 'note']));
  app.post('/api/inspire/implement/settings/run', requireToken, settingsAction('run', []));

  function sqlFailure(err, texts) {
    if (err && err.statusCode) return err;
    const message = String((err && err.message) || err);
    const submitted = /^SQL failed \((\d{3})\)/.exec(message);
    const kind = err && err.code === 'SQL_DEADLINE' ? 'deadline'
      : submitted && submitted[1] === '401' ? 'sign_in'
        : I.isReadDenied(message) || PM_ERROR.accessDenied(message) || (submitted && submitted[1] === '403') ? 'denied'
          : submitted ? 'submitted' : isMissingTableError(err) ? 'missing' : 'failed';
    const [status, text] = texts[kind](message);
    // The plain sentence stays; the warehouse's own refusal text rides along, so the response still carries the Permission Required payload.
    return Object.assign(I.badRequest(text, status), kind === 'denied' ? { denial: message } : {});
  }

  const profileFailures = (table) => ({
    deadline: () => [504, `go/inspire read ${table} for Data groups for ${GP.PROFILE_MS / 1000} seconds with no answer, so it stopped; `
      + 'try again once the warehouse is running.'],
    sign_in: (m) => [401, `Databricks did not accept your sign-in to read ${table} for Data groups: ${m}`],
    denied: () => [403, `${U.runUnreadableTablesText([table])}.`],
    submitted: (m) => [502, `Databricks could not read the table for Data groups: ${m}`],
    missing: () => [403, `${U.runUnreadableTablesText([table])}.`],
    failed: (m) => [400, `go/inspire could not read the table for Data groups: ${m}`],
  });

  // The Data Filters of the session the preview names: the money previews and the profile read their tables through them.
  // REQ-389: the Table Scope a wizard preview reads through. The Data step names its choice (asked); with none, the Discover run's scope.
  // c128b1 (REQ-1389): the session row the App reads for one request is read once (the Data Filters and the use case's business name came from two reads of it).
  const sessionRows = new WeakMap();
  async function sessionRowOf(req, warehouseId, catalog, schema, sid) {
    const key = `${warehouseId}|${catalog}|${schema}|${sid}`;
    const kept = sessionRows.get(req) || new Map();
    sessionRows.set(req, kept);
    if (!kept.has(key)) {
      const read = appTokenOf(req).then((token) => fetchInspireSessionWidgetRow(req.dbHost, token, warehouseId, catalog, schema, sid));
      kept.set(key, read);
      read.catch(() => kept.delete(key));
    }
    return kept.get(key);
  }
  async function launchScopesOf(req, warehouseId, asked, sid = sessionIdOf(req)) {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const session = await sessionRowOf(req, warehouseId, catalog, schema, sid);
    if (!session) throw I.badRequest(`No go/inspire session ${sid} is in this go/inspire database, so go/inspire cannot read its Data Filters.`, 404);
    return previewScopesOf(asked, parseTableScopeText(session.table_scope).scopes);
  }

  function builtData(history) {
    const built = I.previousBuilt(history);
    const spec = built && built.spec_json && typeof built.spec_json === 'object' ? built.spec_json : {};
    return spec.data && typeof spec.data === 'object' ? spec.data : {};
  }

  function profiledTable(useCase, data, asked = '') {
    const chosen = String(asked || '').trim();
    if (chosen) return chosen;
    const primary = I.primaryTableOf(useCase) || I.useCaseTables(useCase)[0] || '';
    const swaps = data.tables && typeof data.tables === 'object' ? data.tables : {};
    const swapped = Object.keys(swaps).find((k) => k.replace(/`/g, '').toLowerCase() === primary.replace(/`/g, '').toLowerCase());
    return swapped === undefined ? primary : String(swaps[swapped] || primary).trim();
  }

  // Request for Access (REQ-311): the Permission Required dialog checks whether a destination is set, then sends the request.
  // REQ-645 (supersedes SEC-02): Request for Access and SCIM go with the App token (the person's token never holds 'unity-catalog'); the
  // person is named by behalf_of. Only the catalog links list uses the person's own token.
  const scopeOf = (raw) => (Array.isArray(raw) ? raw.map((x) => String(x || '').trim()).filter(Boolean) : undefined);
  const accessRequestCall = (req, token) => (path, opts) => jsonOf(dbFetch, req.dbHost, token, path, opts);
  app.post('/api/access-request/check', requireToken, async (req, res) => {
    const token = P.personTokenOf(req);
    if (!token) return res.status(401).json(RP.noPersonTokenBody(req.policyKey));
    try {
      // c36 (C36-W11-04): Try again with nothing the dialog can name as an object (a grant on a function) has nothing to check, so it answers no results.
      if (Array.isArray(req.body?.objects) && !req.body.objects.length) return res.json({ results: [] });
      // c36 (REQ-795): {objects} is Try again: can the person read each object now, with their own token. Nothing is sent.
      const checked = req.body && req.body.objects !== undefined ? AR.checkObjects(req.body.objects) : null;
      if (checked) return checked.error ? res.status(400).json({ error: checked.error }) : res.json(await AR.readableNow(accessRequestCall(req, token), checked.objects));
      const who = RP.forwardedPerson(req.headers || {});
      const appCall = accessRequestCall(req, await appTokenOf(req));
      return res.json(await AR.checkAccessRequest({ call: appCall, person: await AR.resolvePerson(appCall, who), personCall: accessRequestCall(req, token), who, statements: req.body?.statements, host: req.dbHost, scope: scopeOf(req.body?.scope) }));
    } catch (err) {
      return sendError(res, err);
    }
  });
  app.post('/api/access-request', requireToken, async (req, res) => {
    const token = P.personTokenOf(req);
    if (!token) return res.status(401).json(RP.noPersonTokenBody(req.policyKey));
    try {
      const who = RP.forwardedPerson(req.headers || {});
      const appCall = accessRequestCall(req, await appTokenOf(req));
      // REQ-521: {objects} is Request Access for picked objects; any grantee in the body is ignored.
      if (req.body && req.body.objects !== undefined) {
        const checked = AR.checkObjects(req.body.objects);
        if (checked.error) return res.status(400).json({ error: checked.error });
        return res.json(await AR.sendObjectRequest({ call: appCall, person: await AR.resolvePerson(appCall, who), who, objects: checked.objects, app: appId, host: req.dbHost }));
      }
      return res.json(await AR.sendAccessRequest({ call: appCall, person: await AR.resolvePerson(appCall, who), personCall: accessRequestCall(req, token), who, statements: req.body?.statements, host: req.dbHost, scope: scopeOf(req.body?.scope) }));
    } catch (err) {
      return sendError(res, err);
    }
  });

  // The three latest rates of a money rule's rate table, into its base currency, read with the App's service principal (REQ-418).
  app.post('/api/money/rate-sample', requireToken, async (req, res) => {
    const token = req.dbToken;
    try {
      const warehouseId = warehouseOf(req);
      const scopes = await launchScopesOf(req, warehouseId, req.body?.table_scope);
      const column = req.body?.rate_column;
      const made = column ? GP.rateColumnSampleSql(req.body?.table, req.body?.currency_column, column, scopes)
        : GP.rateSampleSql(req.body?.rate_table, req.body?.base, scopes);
      if (!made) throw I.badRequest('Name the rate table and its columns, or the use case table, its currency column and its rate column, to read the rates.');
      const found = await executeSql(req.dbHost, token, warehouseId, made.sql, made.parameters, { rowLimit: GP.RATE_SAMPLE_ROWS, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '10s' });
      return res.json({ rates: sqlResultToObjects(found).map((r) => ({ currency: String(r.currency ?? ''), rate: Number(r.rate) })) });
    } catch (err) {
      return sendError(res, sqlFailure(err, profileFailures(String(req.body?.rate_table?.table || 'the rate table'))));
    }
  });

  app.post('/api/money/currency-rates', requireToken, async (req, res) => {
    const token = req.dbToken;
    const asked = String(req.body?.base || '').trim().toUpperCase();
    try {
      // A table with no currency column is read for the one code its value is written in (REQ-103): no table read, the codes come from the request.
      const byColumn = String(req.body?.currency_column || '').trim() !== '';
      const codes = byColumn ? [] : (Array.isArray(req.body?.codes) ? req.body.codes : []).map((c) => String(c ?? '').trim().toUpperCase()).filter((c) => /^[A-Z]{3}$/.test(c));
      if (!byColumn && !codes.length) throw I.badRequest('Name the currency the value is written in, as a three-letter code such as USD.');
      if (asked && !/^[A-Z]{3}$/.test(asked)) throw I.badRequest('Name the reporting currency as a three-letter code such as USD.');
      const warehouseId = byColumn ? warehouseOf(req) : '';
      let currencies = codes.map((code) => ({ code, records: null }));
      if (byColumn) {
        const scopes = await launchScopesOf(req, warehouseId, req.body?.table_scope);
        const made = GP.currencySpreadSql(req.body?.table, req.body?.currency_column, scopes);
        if (!made) throw I.badRequest('Name the use case table and its currency column, and the reporting currency as a three-letter code such as USD.');
        const found = await executeSql(req.dbHost, token, warehouseId, made.sql, made.parameters, { rowLimit: GP.CURRENCY_SPREAD_ROWS, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '10s' });
        currencies = sqlResultToObjects(found).map((r) => ({ code: String(r.currency ?? '').trim().toUpperCase(), records: Number(r.records) }));
      }
      const capped = byColumn && currencies.length >= GP.CURRENCY_SPREAD_ROWS;
      const base = asked || (currencies[0] ? currencies[0].code : 'USD');
      const rates = await FX.currencyRates({ base, codes: currencies.map((c) => c.code) });
      return res.json({ ...rates, currencies, capped });
    } catch (err) {
      return sendError(res, sqlFailure(err, profileFailures(String(req.body?.table || 'the use case table'))));
    }
  });

  app.post('/api/money/value-preview', requireToken, async (req, res) => {
    const token = req.dbToken;
    try {
      const warehouseId = warehouseOf(req);
      const scopes = await launchScopesOf(req, warehouseId, req.body?.table_scope);
      const made = GP.moneyValueSampleSql(req.body?.table, req.body?.value, scopes, req.body?.lost_filter ?? null);
      if (!made) throw I.badRequest('Name the use case table, and the value: a fixed amount, one column, or an equation over its columns, with one currency.');
      const found = await executeSql(req.dbHost, token, warehouseId, made.sql, made.parameters, { rowLimit: GP.MONEY_VALUE_ROWS, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '10s' });
      return res.json({ rows: sqlResultToObjects(found).map((r) => ({ stake: Number(r.stake), currency: String(r.currency ?? '') })) });
    } catch (err) {
      return sendError(res, sqlFailure(err, profileFailures(String(req.body?.table || 'the use case table'))));
    }
  });

  // REQ-432: the Calculate estimate. ONE statement reads a sample of the use case table; the amount counted per sampled record is scaled
  // to every eligible record and to a year (VY.extrapolate). It starts no Build and no job, and it never answers 0 for a value it could not read.
  // REQ-435: typed drivers (value that is not in the data) are added to that part, and attribution scales the total; drivers alone run no SQL.
  async function estimateYearly(req, warehouseId, table, answers) {
    const money = answers.money && typeof answers.money === 'object' ? answers.money : {};
    const hasData = !!money.value && typeof money.value === 'object';
    const driven = VDC.validate(answers, I.badRequest);
    if (!hasData && !driven) throw I.badRequest('Answer the Value at stake questions first: how much each record is worth, and in which currency.');
    const attribution = driven ? driven.attribution_pct : VDC.attributionOf(answers, I.badRequest);
    I.validateUseCaseId(q(req, 'use_case_id'));
    const withParts = (yearly, currency, data) => {
      const made = VDC.combine({ drivers: driven ? driven.drivers : {}, attribution_pct: attribution, currency, data });
      return { ...yearly, entries: [{ kind: 'money', unit: currency, amount: made.total.amount }], ...made };
    };
    if (!hasData) {
      const head = { verb: 'VALUE AT STAKE', period: VY.PERIOD, estimated: true, basis: null };
      return withParts(head, driven.currency, null);
    }
    if (!table) throw I.badRequest('Name the use case table to estimate the value on.');
    const asked = String(money.value.currency || '').trim().toUpperCase();
    if (driven && asked && asked !== driven.currency) throw I.badRequest(`The value from the data is in ${asked} but the answer currency is ${driven.currency}; use one currency for both.`);
    const scopes = await launchScopesOf(req, warehouseId, req.body?.table_scope);
    await refuseMetricView(req, warehouseId, table);
    const columns = GP.scopedColumns(await I.readPickedTable(table, () => sqlRows(req.dbHost, req.dbToken, warehouseId, I.columnsStatement(table))), scopes, table);
    const dateColumn = VY.dateColumnOf(columns);
    // c25_nodate (RC7-B-03 class): no date column, or a text date where no value parses, is no dead end: the period the person gave or one assumed year scales the sample.
    const period = VY.periodOf(req.body?.period_days);
    const textDate = dateColumn ? VY.isTextDate(columns, dateColumn) : false;
    const made = GP.moneyYearlySampleSql(table, money.value, dateColumn, scopes, answers.lost_filter ?? null, textDate, period.days);
    if (!made) throw I.badRequest('Name the value: a fixed amount, one column, or an equation over the table columns, with one currency.');
    const found = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, made.sql, made.parameters, { rowLimit: 100, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }));
    const entries = found.map((r) => ({ kind: 'money', unit: String(r.currency ?? ''), amount: Number(r.stake) })).filter((e) => e.unit && e.amount > 0);
    const basis = found[0] || {};
    // RC6-B-08: a date kept as text where no value parses gives no days: the period scales the sample, never a SQL error or a wrong number.
    const unscaled = !dateColumn || (found.length && !(Number(basis.days) > 0));
    const read = VY.yearlyOf({ entries, sampled: basis.sampled, eligible: basis.eligible, days: unscaled ? period.days : basis.days, kpi: answers.kpi, rule: money.rule });
    const yearly = read && unscaled ? { ...read, period_days: period.days, period_assumed: period.assumed } : read;
    if (!yearly) throw I.badRequest(`go/inspire read a sample of ${table} and found no record that counts toward the value, so it shows no number.`, 422);
    const units = [...new Set(yearly.entries.map((e) => e.unit))];
    if (driven) {
      const other = units.find((u) => u !== driven.currency);
      if (other) throw I.badRequest(`The value from the data is in ${other} but the answer currency is ${driven.currency}; use one currency for both.`);
    } else if (attribution === 100) {
      return yearly;
    } else if (units.length !== 1) {
      throw I.badRequest('The share of this value the use case earns needs the value in one currency; the data gives more than one.');
    }
    const currency = driven ? driven.currency : units[0];
    return withParts(yearly, currency, { amount: yearly.entries.reduce((sum, e) => sum + e.amount, 0) });
  }

  const estimateFailure = (err, table) => sqlFailure(err, profileFailures(table || 'the use case table'));
  const answersOf = (req) => (req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {});

  // REQ-472 (c): the model reviews the estimate's yearly amount. The number is never changed; a review that fails gives no `review`, never an error.
  async function estimateReview(req, warehouseId, yearly) {
    try {
      const amount = yearly.total && Number.isFinite(yearly.total.amount) ? yearly.total.amount : (yearly.entries || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const useCase = await planUseCaseOf(req, warehouseId, I.validateUseCaseId(q(req, 'use_case_id')));
      const anchor = await anchorOf(req, useCase);
      const got = await reviewOf(req, useCase, anchor, amount, { drivers: [] });
      if (got.failed) return { review: { approved: false, model: null, reason: got.failed, amount: null, anchor, tuned: false } };
      const ceiling = anchor ? anchor.high : VALUE_RANGE.high;
      return { review: { approved: (got.approved || VR.agrees(got.amount, amount)) && amount <= ceiling, model: got.model, reason: got.reason, amount: got.amount, anchor, tuned: false } };
    } catch {
      return {};
    }
  }

  app.post('/api/inspire/value/estimate', requireToken, async (req, res) => {
    const table = String(req.body?.table || '').trim();
    try {
      const warehouseId = warehouseOf(req);
      const yearly = await estimateYearly(req, warehouseId, table, answersOf(req));
      return res.json({ yearly, disclaimer: VALUE_DISCLAIMER.full, ...(await estimateReview(req, warehouseId, yearly)) });
    } catch (err) {
      return sendError(res, estimateFailure(err, table));
    }
  });

  // REQ-436: the case plan. The model names the case, filter, groupings, metrics and what each driver asks; every name is checked against the
  // table. One grouped SQL reads the counts. A model that cannot answer gives the fallback plan, never a 5xx.
  // The reason a model gave no plan, in words the person can act on: a refusal names the grant, any other answer carries the model's own words.
  function modelRefusal(endpoint, got) {
    if (got.status === 401 || got.status === 403) return `The App cannot query the model ${endpoint}. Give the go/inspire App Can query on that serving endpoint (or EXECUTE on its system.ai model service).`;
    const said = String((got.data && (got.data.message || got.data.error)) || '').trim().replace(/[.\s]+$/, '');
    return `The model ${endpoint} answered HTTP ${got.status || 'error'}${said ? `: ${said}` : ''}.`;
  }

  const PLAN_MODEL_TRIES = 4;
  // FX-51 (REQ-448, D50): one use case is worth 100K-100M a year. The prompt says so (it never clamps); a planned value outside it is asked once more.
  const VALUE_RANGE = { low: 100000, high: 100000000 };
  const outsideRange = (amount, range = VALUE_RANGE) => !Number.isFinite(amount) || amount < range.low || amount > range.high;
  // The range the plan is asked to land in: the anchor's when the anchor call answered, else the generic one.
  const rangeOf = (anchor) => (anchor ? { low: anchor.low, high: anchor.high } : VALUE_RANGE);
  // REQ-451: every amount in the prompt carries the run's currency code, and the model is told to write its own with it.
  const rangeMessages = (messages, retry, anchor = null, currency = 'USD') => {
    const { low, high } = rangeOf(anchor);
    const money = (n) => `${n} ${currency}`;
    const unit = ` Write every money amount in a "why" with ${currency} after it, never a bare number.`;
    const lead = anchor
      ? `\nThis use case is likely worth about ${money(anchor.typical)} per year (between ${money(low)} and ${money(high)})${anchor.reason ? `: ${anchor.reason}` : ''}. Choose the estimates so the total lands in that range and near the likely value, and say in each driver's "why" which driver moves the value into it.${unit} Never leave every driver off.`
      : `\nOne use case is usually worth ${low}-${high} per year, in ${currency}: choose the estimates so the total lands in that range, and say in each driver's "why" which driver moves the value into it.${unit} Never leave every driver off.`;
    return messages.map((m, i) => (i === 0
      ? { ...m, content: `${m.content}${lead}` }
      : i === messages.length - 1 && retry
        ? { ...m, content: `${m.content}\nYour previous plan gave ${money(retry.amount)} per year, which is ${retry.amount === 0 ? `zero, and a use case is never worth 0 ${currency}` : retry.amount < low ? `below ${money(low)}` : `above ${money(high)}`}. Plan again so the total is between ${money(low)} and ${money(high)} per year.` }
        : m));
  };
  // The yearly the plan gives with its own defaults (what bulk Calculate saves), or null when the plan has no readable amount.
  const defaultYearlyOf = (plan) => {
    const got = VCP.yearlyOf(plan, { currency: 'USD' });
    return got.yearly ? got.yearly.total.amount : null;
  };

  // REQ-472: the one endpoint loop every value model call goes through (plan, anchor, review). { endpoint, got } or { reason }.
  // RC7W-W4-05: a model answers one prompt differently each time (temperature is refused), so a prompt keeps its answer for an hour: one press, one answer.
  const modelAnswers = new Map();
  async function askChatModel(req, messages, maxTokens, low = false) {
    const key = JSON.stringify([messages, maxTokens]);
    const kept = modelAnswers.get(key);
    if (kept && Date.now() - kept.at < 3600000) return kept.answer;
    const answer = await askChatModelOnce(req, messages, maxTokens, low);
    if (answer.got) { modelAnswers.set(key, { at: Date.now(), answer }); if (modelAnswers.size > 500) modelAnswers.delete(modelAnswers.keys().next().value); }
    return answer;
  }
  // D-C52-19: `low` (the anchor and its factor top-up) asks a reasoning-family model for reasoning_effort low; plan and review do not.
  // c128b1 (REQ-1389): one request's model calls (anchor, plan, reviews) read the endpoint list once, and a route that is going to ask the model starts that read
  // with its other reads, so the list is not a round of its own in front of the first model call.
  function chatModelListOf(req, token) {
    req.chatModelList = req.chatModelList || appChatModels(chatCall(req, token), {});
    return req.chatModelList;
  }
  function warmChatModels(req) {
    appTokenOf(req).then((token) => chatModelListOf(req, token)).catch(() => {}); // askChatModelOnce reads the same promise and answers its failure
  }
  async function askChatModelOnce(req, messages, maxTokens, low = false) {
    try {
      const token = await appTokenOf(req);
      const { names, listed, reason, served = {} } = await chatModelListOf(req, token);
      if (!names.length) return { reason: listed.ok ? reason : `The list of model endpoints answered HTTP ${listed.status || 'error'}.` };
      // FX-46 (D13/D20): the first listed model may be one the App cannot query or that rejects the call; the next ready ones are tried
      // (at most PLAN_MODEL_TRIES), and a refusal of every one reports the first, which names the grant.
      let firstFailure = '';
      for (const name of names.slice(0, PLAN_MODEL_TRIES)) {
        const body = { messages, max_tokens: maxTokens };
        const tried = low ? await invokeWithEffort(chatCall(req, token), name, served[name] || name, body) : await invokeChatModel(chatCall(req, token), name, body);
        if (tried.ok) return { endpoint: name, got: tried };
        firstFailure = firstFailure || modelRefusal(name, tried);
      }
      return { reason: firstFailure };
    } catch (err) {
      return { reason: 'The model could not be reached.' };
    }
  }

  // FX-101: a reasoning model's thinking counts against max_tokens; the live plan needed 1681 in all, so 1500 cut it mid-JSON (D-aws-05: every JSON call uses FB.JSON_ANSWER_MAX_TOKENS).
  async function modelPlanOf(req, table, columns, groupBy, useCase = null, retry = null, anchor = null, counted = null, currency = 'USD') {
    const without = (reason) => ({ ...VCP.defaultPlanOf(useCase, columns, groupBy), facts: { rows: counted ? Number(counted.records) || 0 : 0 }, model_reason: reason });
    const asked = await askChatModel(req, rangeMessages(VCP.planMessages({ table, columns, useCase, rows: counted && Number(counted.records) }), retry, anchor, currency), FB.JSON_ANSWER_MAX_TOKENS);
    if (!asked.got) return without(asked.reason);
    const plan = VCP.planFrom(asked.got.data, columns, groupBy, counted ? Number(counted.records) || 0 : null);
    const usable = plan.drivers.some((d) => d.on) || plan.metrics.length || plan.case_filter || plan.case_noun !== 'record';
    return usable ? { ...plan, model: asked.endpoint } : without('The model reply was not a usable plan.');
  }

  // REQ-472 (a): the anchor, one model call before the plan; null when the model gives none (the generic range is used then).
  async function anchorOf(req, useCase, records) {
    const asked = await askChatModel(req, VR.anchorMessages({ useCase, businessName: useCase.business_name, records, range: VALUE_RANGE }), FB.JSON_ANSWER_MAX_TOKENS, true);
    const anchor = asked.got ? VR.anchorFrom(asked.got.data, VALUE_RANGE) : null;
    if (!anchor || !anchor.economic_factors.length || anchor.economic_factors.length >= VR.FACTOR_MIN) return anchor; // 0 factors: the model judged none relevant
    // D-uae-03b: 1 to 3 factors; one more ask for distinct ones, and the anchor factors stay when it fails.
    const more = await askChatModel(req, VR.factorTopUpMessages({ useCase, businessName: useCase.business_name, have: anchor.economic_factors }), FB.JSON_ANSWER_MAX_TOKENS, true);
    return more.got ? { ...anchor, economic_factors: VR.factorsWithTopUp(anchor.economic_factors, more.got.data) } : anchor;
  }

  // REQ-472 (c): one review of `amount` by the model: { approved, amount, reason, model } or { failed: reason }.
  async function reviewOf(req, useCase, anchor, amount, plan) {
    const asked = await askChatModelOnce(req, VR.reviewMessages({ useCase, businessName: useCase.business_name, anchor, amount, drivers: VR.onDriversOf(plan) }), FB.JSON_ANSWER_MAX_TOKENS);
    if (!asked.got) return { failed: asked.reason };
    const got = VR.reviewFrom(asked.got.data);
    return got ? { ...got, model: asked.endpoint } : { failed: 'The AI reviewer gave no usable review.' };
  }

  // FX-34 (D5): the use case the plan is for (name, statement, business value). Unreadable: the id alone, so the plan is still its own.
  async function planUseCaseOf(req, warehouseId, useCaseId) {
    try {
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const track = await appTokenOf(req);
      const [row, business_name] = await Promise.all([loadUseCase(req.dbHost, track, warehouseId, catalog, schema, sessionIdOf(req), useCaseId),
        sessionRowOf(req, warehouseId, catalog, schema, sessionIdOf(req)).then((s) => String((s && s.business_name) || ''), () => '')]);
      return { id: useCaseId, use_case: (row && (row.user_use_case_name || row.use_case)) || useCaseId, statement: row && row.statement, business_value: row && row.business_value, business_name };
    } catch {
      return { id: useCaseId, use_case: useCaseId, business_name: '' };
    }
  }

  // REQ-472 (c) / REQ-474: review the plan's default value; while the reviewer does not approve and names an amount, scale the money inputs to it and
  // review again (up to REVIEW_ROUNDS reviews). A reviewer that names the plan's own value (within 1%) approves it. Never approved above the cap.
  async function reviewAndTune(req, useCase, anchor, start) {
    const made = (approved, extra) => ({ approved, model: null, reason: '', amount: null, anchor, tuned: false, ...extra });
    let plan = start;
    let tuned = false;
    let last = null;
    for (let round = 0; round < VR.REVIEW_ROUNDS; round += 1) {
      const current = defaultYearlyOf(plan);
      const got = await reviewOf(req, useCase, anchor, current, plan);
      if (got.failed) return { plan, review: made(false, { reason: got.failed, tuned }) };
      last = got;
      if (got.approved || VR.agrees(got.amount, current)) {
        const ceiling = anchor ? anchor.high : VALUE_RANGE.high;
        return { plan, review: made(current <= ceiling, { model: got.model, reason: got.reason, amount: got.amount, tuned }) };
      }
      // RC7-B-15: a reviewer figure outside the yearly range is a figure for another period or unit (a week, a record), never the plan's yearly value.
      const next = got.amount > 0 && !outsideRange(got.amount, rangeOf(anchor)) ? VCP.scaleToTarget(plan, got.amount) : null;
      if (!next) break;
      plan = next;
      tuned = true;
    }
    return { plan, review: made(false, { model: last && last.model, reason: last ? last.reason : '', amount: last ? last.amount : null, tuned }) };
  }

  const currencyOf = (v) => (/^[A-Za-z]{3}$/.test(String(v ?? '').trim()) ? String(v).trim().toUpperCase() : 'USD');

  // REQ-594d: up to 3 Marketplace listings that fit one value factor, each installed (catalog) or request_access (listing link). Read only; a workspace without Marketplace gives none.
  app.get('/api/inspire/value/marketplace', requireToken, async (req, res) => {
    try {
      const factor = { id: String(q(req, 'factor') || '').trim(), label: String(q(req, 'label') || '').trim(), series: String(q(req, 'series') || '').trim() };
      if (!factor.id) throw I.badRequest('Name the value factor to find Marketplace data for.');
      const read = fetchJsonFor(req);
      const installed = await read('/api/2.1/marketplace-consumer/installations').then((r) => (r.ok && Array.isArray(r.data.installations) ? r.data.installations : []), () => []);
      const found = new Map();
      for (const word of ML.searchWords(factor)) {
        const got = await read(`/api/2.1/marketplace-consumer/search-listings?query=${encodeURIComponent(word)}&page_size=10`).catch(() => null);
        for (const raw of got && got.ok && Array.isArray(got.data.listings) ? got.data.listings : []) found.set(raw.id, ML.listingOf(raw, installed));
      }
      const catalogs = installed.map((i) => ({ name: i.catalog_name, share: i.share_name }));
      return res.json({ listings: ML.listingsFor(factor, [...found.values()]).slice(0, ML.MAX_LISTINGS).map((l) => ({ id: l.id, name: l.name, provider: l.provider, ...ML.accessOf(l, catalogs, req.dbHost) })) });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/inspire/value/case-plan', requireToken, async (req, res) => {
    const table = String(req.body?.table || '').trim();
    try {
      const warehouseId = warehouseOf(req);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      if (!table) throw I.badRequest('Name the use case table to plan the value on.');
      // The use case, the Data Filters, the table type and the columns are independent warehouse reads: they wait side by side, and the first failure in this order is the one answered.
      warmChatModels(req);
      const useCaseRead = planUseCaseOf(req, warehouseId, useCaseId);
      const reads = await Promise.allSettled([launchScopesOf(req, warehouseId, req.body?.table_scope), refuseMetricView(req, warehouseId, table),
        I.readPickedTable(table, () => sqlRows(req.dbHost, req.dbToken, warehouseId, I.columnsStatement(table)))]);
      const failed = reads.find((r) => r.status === 'rejected');
      if (failed) throw failed.reason;
      const [scopes, , tableColumns] = reads.map((r) => r.value);
      const columns = GP.scopedColumns(tableColumns, scopes, table);
      const dateColumn = VY.dateColumnOf(columns);
      // RC7-B-03: no date column is no dead end: the period the person gave (period_days) or one assumed year scales the counts, and the plan says which.
      let period = dateColumn ? null : VY.periodOf(req.body?.period_days);
      const textDate = dateColumn ? VY.isTextDate(columns, dateColumn) : false;
      const dated = dateColumn ? { date_column: dateColumn, ...(textDate ? { date_text: true } : {}) } : { date_column: '', period_days: period.days, period_assumed: period.assumed };
      const useCase = await useCaseRead;
      // REQ-507: the scope the person chose (checked again here). Its population is counted before the anchor, so the anchor sees the records.
      let chosen = null;
      let scopedPopulation = null;
      let records;
      if (req.body?.scope !== undefined && req.body?.scope !== null) {
        const checked = VS.checkScope(req.body.scope, columns);
        if (!checked.ok) throw I.badRequest(checked.reason);
        chosen = checked.scope;
      }
      {
        const countSql = VCP.currentCountSql(GP, scopes, { case_filter: null, scope: chosen, table, ...dated });
        scopedPopulation = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, countSql.sql, countSql.parameters, { rowLimit: 1, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }))[0] || {};
        const perYear = VY.extrapolate({ amount: Number(scopedPopulation.records), sampled: 1, eligible: 1, days: Number(scopedPopulation.days) });
        records = perYear === null ? undefined : perYear;
      }
      const anchor = await anchorOf(req, useCase, records);
      const range = rangeOf(anchor);
      let read = null;
      const planOnce = async (retry) => {
        let plan = await modelPlanOf(req, table, columns, String(req.body?.group_by || '').trim(), useCase, retry, anchor, scopedPopulation, currencyOf(req.body?.currency));
        if (anchor && anchor.business_revenue_estimate > 0) plan = { ...plan, business_revenue: anchor.business_revenue_estimate }; // REQ-654: the yearly value never passes the business revenue
        // The model's filter is only a suggestion once the person has chosen a scope: it is returned, never applied.
        if (chosen) plan = { ...plan, suggested_filter: plan.case_filter, case_filter: null, scope: chosen };
        // A retry that keeps the same filter, grouping and metrics reads the same counts: they are not read twice.
        let readKey = JSON.stringify([plan.case_filter, plan.grouping, plan.metrics]);
        if (read && read.key === readKey) return { plan, counted: read.counted };
        let made = VCP.groupedSql(GP, scopes, plan, table, dateColumn, textDate);
        let rows = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, made.sql, made.parameters, { rowLimit: VCP.GROUP_MAX_GROUPS, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }));
        // C72-VALUE-NODATA: the model's filter is a guess at which rows are the use case's entity (a concept, not a stored value). A guess that empties a table that has rows
        // is not "no records": the plan is read over the whole table and the guess is returned as suggested_filter, never applied.
        if (plan.case_filter && !rows.length && Number(scopedPopulation && scopedPopulation.records) > 0) {
          plan = { ...plan, suggested_filter: plan.case_filter, case_filter: null };
          readKey = JSON.stringify([plan.case_filter, plan.grouping, plan.metrics]);
          made = VCP.groupedSql(GP, scopes, plan, table, dateColumn, textDate);
          rows = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, made.sql, made.parameters, { rowLimit: VCP.GROUP_MAX_GROUPS, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }));
        }
        // The records and the days come from the whole filtered table (the C5 count), never from the grouped rows.
        let population = scopedPopulation;
        if (!population) {
          const countSql = VCP.currentCountSql(GP, scopes, { ...plan, table, ...dated });
          population = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, countSql.sql, countSql.parameters, { rowLimit: 1, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }))[0] || {};
        }
        // RC6-B-08 / c25_nodate / RC5-BLD-03: a date column (text or not) where no value parses gives no days: the period scales the counts, and the plan says which.
        if (!period && population.records !== undefined && !(Number(population.days) > 0)) period = VY.periodOf(req.body?.period_days);
        if (period) population = { ...population, days: period.days };
        read = { key: readKey, counted: VCP.groupsFrom(rows, plan, population) };
        return { plan, counted: read.counted };
      };
      let { plan, counted } = await planOnce(null);
      // FX-51: a model plan whose default value is outside the range is retried once; still outside, the plan carries value_check and is never saved as calculated.
      let valueCheck = null;
      if (plan.model && counted.days && counted.groups.length) {
        const first = defaultYearlyOf({ ...plan, groups: counted.groups });
        if (first !== null && outsideRange(first, range)) {
          const again = await planOnce({ amount: first });
          const second = again.plan.model && again.counted.days && again.counted.groups.length ? defaultYearlyOf({ ...again.plan, groups: again.counted.groups }) : null;
          if (second !== null) ({ plan, counted } = again);
          const last = second !== null ? second : first;
          if (outsideRange(last, range)) valueCheck = { amount: last, low: range.low, high: range.high };
        }
      }
      if (!counted.days || !counted.groups.length) {
        const reason = `go/inspire found no ${plan.case_noun} in ${table} to plan a value on.`;
        // D-C50-09: a table that exists with no records is a known refusal answered 200 skipped (no console error); source_missing (the table is gone) stays a coded 422.
        // C72-VALUE-NODATA: user input wins: a table with no rows still gives a plan of assumptions (every ask an editable estimate over the period), so the wizard goes on; the bulk path keeps the skipped row.
        if (tableColumns.length) {
          const days = period ? period.days : VY.periodOf(req.body?.period_days).days;
          const base = VCP.defaultPlanOf(useCase, columns, String(req.body?.group_by || '').trim());
          const drivers = base.drivers.map((d) => ({ ...d, asks: d.asks.map((a) => (a.source === 'data' ? { ...a, source: 'estimate', metric: undefined, why: 'An assumption: the table has no rows to count, so type your own number.', assumed: true } : a)) }));
          const manual = { ...base, drivers, case_noun: plan.case_noun, model_reason: reason, table, ...dated, days, period_days: days, period_assumed: true, groups: [], use_case_id: useCaseId };
          return res.json({ skipped: true, reason, code: 'no_records', manual_plan: manual });
        }
        throw Object.assign(I.badRequest(reason, 422), { details: { code: 'source_missing' } });
      }
      // REQ-472 (c): the model reviews the plan's value and tunes it (up to 3 rounds); a review that could not run, or never approved, sets value_check.
      let review = null;
      if (plan.model && defaultYearlyOf({ ...plan, groups: counted.groups }) !== null) {
        const done = await reviewAndTune(req, useCase, anchor, { ...plan, groups: counted.groups });
        ({ review } = done);
        plan = { ...plan, drivers: done.plan.drivers };
        const final = defaultYearlyOf(done.plan);
        valueCheck = !review.approved || outsideRange(final, range) ? { amount: final, low: range.low, high: range.high } : null;
      }
      const likely = defaultYearlyOf({ ...plan, groups: counted.groups }) ?? anchor?.typical; const anchored = Number.isFinite(likely) ? { likely_value: { amount: likely, currency: currencyOf(req.body?.currency), reason: anchor?.reason }, economic_trend: anchor?.economic_trend, economic_factors: anchor?.economic_factors || [] } : {};
      return res.json({ plan: { ...plan, ...anchored, ...(review ? { review } : {}), table, ...dated, ...(dateColumn && period ? { period_days: period.days, period_assumed: period.assumed } : {}), days: counted.days, groups: counted.groups, use_case_id: useCaseId, basis: plan.basis || VCP.PLAN_BASIS, ...(valueCheck ? { value_check: valueCheck } : {}) } });
    } catch (err) {
      return sendError(res, estimateFailure(err, table));
    }
  });

  // REQ-507: the records found, before any money. The table's rows and the range of its date columns, read through the Data Filters; no model, no money.
  async function scopeBaseOf(req) {
    const table = String(req.body?.table || '').trim();
    const warehouseId = warehouseOf(req);
    I.validateUseCaseId(q(req, 'use_case_id'));
    if (!table) throw I.badRequest('Name the use case table to find the records of.');
    const scopes = await launchScopesOf(req, warehouseId, req.body?.table_scope);
    await refuseMetricView(req, warehouseId, table);
    const columns = GP.scopedColumns(await I.readPickedTable(table, () => sqlRows(req.dbHost, req.dbToken, warehouseId, I.columnsStatement(table))), scopes, table);
    const dates = VY.dateColumnsOf(columns);
    const asked = String(req.body?.date_column ?? '').trim();
    if (asked && !dates.some((c) => c.column_name === asked)) throw I.badRequest(`"${asked.slice(0, 80)}" is not a date column of ${table}.`);
    const dateColumn = asked || VY.dateColumnOf(columns) || null;
    return { table, warehouseId, scopes, columns, dates, dateColumn };
  }
  async function factsOf(req, base) {
    const made = VS.factsSql(GP, base.scopes, base.table, base.dates, base.dateColumn);
    const rows = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, base.warehouseId, made.sql, made.parameters, { rowLimit: 1, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }));
    return VS.factsFrom(rows[0], base.dates, base.dateColumn);
  }

  app.post('/api/inspire/value/scope', requireToken, async (req, res) => {
    const table = String(req.body?.table || '').trim();
    try {
      const base = await scopeBaseOf(req);
      return res.json({ facts: { table: base.table, ...(await factsOf(req, base)) } });
    } catch (err) {
      return sendError(res, estimateFailure(err, table));
    }
  });

  // REQ-507: a plain-English filter becomes structure (column, op, values and a relative window), checked against the columns and compiled with
  // bound values. The model never writes SQL; a structured body (the builder, the "Last 12 months" card) skips the model and passes the same checks.
  app.post('/api/inspire/value/filter', requireToken, async (req, res) => {
    const table = String(req.body?.table || '').trim();
    try {
      const base = await scopeBaseOf(req);
      const phrase = String(req.body?.phrase ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
      const structured = req.body?.filters !== undefined || req.body?.window !== undefined;
      let picked;
      if (structured) {
        const filters = VS.checkFilters(req.body.filters, base.columns);
        const window = filters.ok ? VS.checkWindow(req.body.window, base.columns) : filters;
        if (!filters.ok || !window.ok) throw I.badRequest((filters.ok ? window : filters).reason);
        picked = { filters: filters.filters, window: window.window, unmatched: [...filters.unmatched, ...window.unmatched] };
      } else {
        if (!phrase) throw I.badRequest('Say which records to keep, in your own words.');
        const useCase = await planUseCaseOf(req, base.warehouseId, I.validateUseCaseId(q(req, 'use_case_id')));
        const asked = await askChatModel(req, VS.filterMessages({ useCase, table: base.table, columns: base.columns, phrase, dateColumn: base.dateColumn || '' }), FB.JSON_ANSWER_MAX_TOKENS);
        if (!asked.got) return res.json({ scope: null, builder: true, reason: asked.reason || 'The model could not be reached.' });
        const got = VS.filterFrom(asked.got.data, base.columns);
        if (!got.ok) return res.status(422).json({ error: got.reason });
        picked = got;
      }
      const facts = base.dates.length ? await factsOf(req, base) : null;
      let window = null;
      if (picked.window) {
        const lastDay = facts && (facts.date_candidates.find((c) => c.column === picked.window.column) || {}).last;
        window = lastDay ? VS.resolveWindow(picked.window, lastDay) : null;
        // RC5-BLD-03: a date column with no values has no last day: the window is reported as unmatched (like an unknown column), never a 422.
        if (!window) picked.unmatched.push({ phrase: `last ${picked.window.last_n} ${picked.window.unit}s of ${picked.window.column}`, column: picked.window.column, close: [] });
      }
      const scope = { filters: picked.filters, window };
      const made = VS.scopeCountSql(GP, base.scopes, base.table, scope);
      const row = sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, base.warehouseId, made.sql, made.parameters, { rowLimit: 1, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '50s' }))[0] || {};
      const counted = { rows_before: Number(row.rows_before) || 0, rows_after: Number(row.rows_after) || 0 };
      const noun = String(req.body?.case_noun ?? '').replace(/[^A-Za-z ]/g, '').trim().slice(0, 40).toLowerCase() || 'record';
      return res.json({ scope: { phrase, ...scope, ...counted, first: window ? window.start : (facts ? facts.first : null), last: window ? window.end : (facts ? facts.last : null) },
        echo: VS.echoOf({ ...scope, ...counted }, noun), unmatched: picked.unmatched, sql: made.sql });
    } catch (err) {
      return sendError(res, estimateFailure(err, table));
    }
  });

  // The yearly of a shape-2 answer, from its plan and the typed numbers; a 400 names each driver that is wrong. No SQL.
  const manualYearly = (mn, by) => {
    const unit = String(mn.unit || 'USD').slice(0, 8);
    const amount = Number(mn.amount);
    return { verb: String(mn.verb || '').slice(0, 40), period: 'Per Year', estimated: false, calculated: true, currency: unit, total: { unit, amount }, entries: [{ kind: 'money', unit, amount }],
      manual: { by: String(mn.by).trim().slice(0, 120), reason: String(mn.reason).trim().slice(0, 500), saved_by: by } };
  };
  const sendShape2Error = (res, err) => (err && err.errorMap ? res.status(400).json({ error: err.message, errors: err.errorMap }) : sendError(res, err));

  app.post('/api/inspire/value/preview', requireToken, (req, res) => {
    try {
      // REQ-586a: a value spec is priced by the one engine (valueFormula.js calculateValue), refused specs included; no SQL.
      const spec = req.body?.spec;
      if (spec && typeof spec === 'object' && !Array.isArray(spec)) return res.json({ value: calculateValue(spec) });
      return res.json({ yearly: shape2Yearly(req.body?.plan, req.body?.answers) });
    } catch (err) {
      return sendShape2Error(res, err);
    }
  });

  // REQ-435: the saved Calculate answers, one append-only version row per save in __inspire_value_answers (see lib/valueAnswers.js).
  const answersTable = (req) => {
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    return `\`${catalog}\`.\`${schema}\`.\`__inspire_value_answers\``;
  };
  const savedBy = (req) => String(req.headers['x-forwarded-email'] || req.headers['x-forwarded-preferred-username'] || '').trim();
  // REQ-507: an approved story carries who approved it and when, stamped here; whatever the browser sent for them is never kept.
  const storyStamped = (req, answers) => {
    const story = answers.story;
    if (!story || typeof story !== 'object' || Array.isArray(story)) return answers;
    const { approved_by: _by, approved_at: _at, ...rest } = story;
    return { ...answers, story: story.approved === true ? { ...rest, approved_by: savedBy(req), approved_at: new Date().toISOString() } : rest };
  };
  const readAnswers = async (req, warehouseId, made) => {
    try {
      return sqlResultToObjects(await executeSql(req.dbHost, await appTokenOf(req), warehouseId, made.sql, made.parameters));
    } catch (err) {
      if (isMissingTableError(err)) return [];
      throw err;
    }
  };
  const appendAnswers = async (req, warehouseId, table, row) => {
    const made = VA.insertSql(table, row);
    const insert = async () => executeSql(req.dbHost, await appTokenOf(req), warehouseId, made.sql, made.parameters);
    // The table is created only when the INSERT finds it missing, not on every save.
    await insert().catch(async (err) => {
      if (!isMissingTableError(err)) throw err;
      await executeSql(req.dbHost, await appTokenOf(req), warehouseId, VA.createSql(table));
      return insert();
    });
  };
  // REQ-569: { version, useCaseId }: the next version of the answers the session saved under either id form, and the form to append under.
  const savedVersion = (rows) => rows[0] && rows[0].latest !== null && rows[0].latest !== undefined;
  const nextVersion = async (req, warehouseId, table, sid, asked) => {
    const found = await eitherIdFound(asked, (id) => readAnswers(req, warehouseId, VA.latestVersionSql(table, sid, id)), savedVersion);
    return { version: (savedVersion(found.rows) ? Number(found.rows[0].latest) : 0) + 1, useCaseId: found.id };
  };

  // REQ-436 (C5): a shape-2 entry is stale when the table's records per year under the same filter differ from the saved plan's by more than
  // 10%. One count per distinct table and filter; a count that fails, or a scope that cannot be read, is not stale.
  async function staleOf(req, warehouseId, versions) {
    const planOf = (v) => (v.answers && v.answers.shape === 2 && v.answers.plan && typeof v.answers.plan === 'object' ? v.answers.plan : null);
    if (!versions.some(planOf)) return versions.map(() => false);
    let scopes = null;
    try {
      scopes = await launchScopesOf(req, warehouseId, undefined);
    } catch {
      return versions.map(() => false);
    }
    const counted = new Map();
    const countOf = (plan) => {
      const key = JSON.stringify([plan.table, plan.date_column, plan.period_days || null, plan.case_filter, plan.scope || null]);
      if (!counted.has(key)) {
        counted.set(key, (async () => {
          try {
            const made = VCP.currentCountSql(GP, scopes, plan);
            return sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, made.sql, made.parameters))[0] || null;
          } catch {
            return null;
          }
        })());
      }
      return counted.get(key);
    };
    return Promise.all(versions.map(async (v) => {
      const plan = planOf(v);
      if (!plan) return false;
      const row = await countOf(plan);
      return row ? VCP.isStale(plan, row) : false;
    }));
  }

  // REQ-480: one model call reviews the whole run once its values are saved: a realistic run total, a scale per use case and one reason. The review is saved
  // as a row of the answers table (VR.RUN_REVIEW_ID); valueTotals reads it. With no model the hard limit still applies and the row says ai_checked false.
  app.post('/api/inspire/value/run-review', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = String(sessionIdOf(req));
      const table = answersTable(req);
      const rows = (await readAnswers(req, warehouseId, VA.latestSql(table, sid))).filter((r) => String(r.use_case_id) !== VR.RUN_REVIEW_ID);
      const versions = rows.map((r) => [String(r.use_case_id), VA.versionOf(r)]).filter(([, v]) => v.yearly && v.yearly.total && Number(v.yearly.total.amount) > 0 && !v.yearly.too_large);
      if (!versions.length) return res.json({ review: null, reason: 'No use case has a saved value yet.' });
      const cases = await mapLimit(versions, 4, async ([id, v]) => {
        const uc = await planUseCaseOf(req, warehouseId, id);
        return { id, name: uc.use_case, kind: v.yearly.verb || '', amount: Number(v.yearly.total.amount), currency: v.yearly.total.unit || v.yearly.currency || '', business_name: uc.business_name };
      });
      const businessName = (cases.find((c) => c.business_name) || {}).business_name || '';
      const review = await VR.reviewRun({ businessName, useCases: cases,
        ask: async (messages) => { const asked = await askChatModel(req, messages, FB.JSON_ANSWER_MAX_TOKENS); return asked.got ? asked.got.data : null; } });
      const saved = { ai_checked: review.ai_checked, reason: review.reason, scales: review.scales };
      const { version } = await nextVersion(req, warehouseId, table, sid, VR.RUN_REVIEW_ID);
      await appendAnswers(req, warehouseId, table, { sessionId: sid, useCaseId: VR.RUN_REVIEW_ID, version, answers: { review: saved }, yearly: {}, savedBy: savedBy(req), note: 'run review' });
      onValueSaved(req, sid, q(req, 'warehouse_id'), q(req, 'inspire_database'));
      return res.json({ review: { ...saved, counted_total: review.counted_total }, version });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.get('/api/inspire/value/answers', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = String(sessionIdOf(req));
      const table = answersTable(req);
      const rows = await readAnswers(req, warehouseId, VA.latestSql(table, sid));
      const versions = rows.map((r) => [String(r.use_case_id), VA.versionOf(r)]);
      const stale = await staleOf(req, warehouseId, versions.map(([, v]) => v));
      return res.json({ answers: Object.fromEntries(versions.map(([id, v], i) => [id, { ...v, stale: stale[i] }])) });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.put('/api/inspire/value/answers', requireToken, async (req, res) => {
    const asked = String(req.body?.table || '').trim();
    try {
      const warehouseId = warehouseOf(req);
      const sid = String(sessionIdOf(req));
      const table = answersTable(req);
      const useCaseId = q(req, 'use_case_id');
      const answers = storyStamped(req, answersOf(req));
      // REQ-771: a number a person typed (who, why) is saved as it is, as the value of this version; nothing is estimated.
      const mn = answers.manual;
      if (mn && !(Number.isFinite(Number(mn.amount)) && Number(mn.amount) >= 0 && String(mn.by || '').trim() && String(mn.reason || '').trim())) throw Object.assign(I.badRequest('A manual value needs a number, who set it and why.'), { errorMap: { manual: 'needed' } });
      const yearly = mn ? manualYearly(mn, savedBy(req))
        : answers.shape === 2 ? shape2Yearly(answers.plan, answers)
        : await estimateYearly(req, warehouseId, asked, answers).catch((err) => { throw estimateFailure(err, asked); });
      const { version, useCaseId: saved } = await nextVersion(req, warehouseId, table, sid, useCaseId);
      await appendAnswers(req, warehouseId, table, { sessionId: sid, useCaseId: saved, version, answers, yearly, savedBy: savedBy(req), note: '' });
      onValueSaved(req, sid, q(req, 'warehouse_id'), q(req, 'inspire_database'));
      return res.json({ version, yearly, disclaimer: VALUE_DISCLAIMER.full });
    } catch (err) {
      return sendShape2Error(res, err);
    }
  });

  app.get('/api/inspire/value/answers/history', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = String(sessionIdOf(req));
      const useCaseId = q(req, 'use_case_id');
      I.validateUseCaseId(useCaseId);
      const rows = await eitherIdRows(useCaseId, (id) => readAnswers(req, warehouseId, VA.historySql(answersTable(req), sid, id)));
      return res.json({ history: rows.map((r) => ({ ...VA.versionOf(r), note: r.note ?? '' })) });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/inspire/value/answers/undo', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = String(sessionIdOf(req));
      const table = answersTable(req);
      const useCaseId = q(req, 'use_case_id');
      I.validateUseCaseId(useCaseId);
      const found = await eitherIdFound(useCaseId, (id) => readAnswers(req, warehouseId, VA.historySql(table, sid, id, 2)));
      const [latest, previous] = found.rows.map(VA.versionOf);
      if (!previous) throw I.badRequest('There is no earlier version of these answers to go back to.', 409);
      const version = latest.version + 1;
      await appendAnswers(req, warehouseId, table, { sessionId: sid, useCaseId: found.id, version, answers: previous.answers, yearly: previous.yearly, savedBy: savedBy(req), note: `undo of v${latest.version}` });
      onValueSaved(req, sid, q(req, 'warehouse_id'), q(req, 'inspire_database'));
      return res.json({ version, answers: previous.answers, yearly: previous.yearly });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // REQ-432: the value each built use case measured, scaled the same way: its stake per scored record, to every eligible record of its
  // source table, to a year. A use case with no measured value, or no readable basis, is absent (never 0).
  // REQ-440: the measured per-year value of each use case of a run whose MVP measured money: {id: yearly}. One builder for
  // GET /api/inspire/value/yearly and the "measured" status of GET /api/inspire/value/totals.
  // `read` holds rows the caller already read for this run ({ledgerRows, specRows, tableRows}); the same statement is not sent again.
  async function measuredYearlyOf(req, warehouseId, sid, parsedDb, read = null) {
    const readOrEmpty = async (sql, parameters) => {
      try {
        return sqlResultToObjects(await executeSql(req.dbHost, req.dbToken, warehouseId, sql, parameters));
      } catch (err) {
        if (isMissingTableError(err)) return [];
        throw err;
      }
    };
    const measured = IV.valueOfSession(read ? read.ledgerRows : await readOrEmpty(IV.valueSessionSql(IV.valueLedgerTable(parsedDb), String(sid)))).use_cases;
    const ids = Object.keys(measured).filter((id) => measured[id].measured && (measured[id].at_stake || []).length);
    if (!ids.length) return {};
    const [specRows, tableRows] = await Promise.all([
      read ? read.specRows : readOrEmpty(VE.latestSpecsSql(I.implementTableName(parsedDb.catalog, parsedDb.schema), sid)),
      read ? read.tableRows : readOrEmpty(`SELECT id, primary_table FROM ${IV.qualified(parsedDb, '__inspire_usecases')} WHERE session_id = ${sid}`),
    ]);
    const specs = new Map(specRows.map((r) => [String(r.use_case_id), VE.parseSpec(r.spec)]));
    const tables = new Map(tableRows.map((r) => [String(r.id), I.primaryTableOf({ primary_table: r.primary_table })]));
    // The all-runs read hands over the runs' Table Scope text and one memo: runs on one table share one basis read.
    const scopes = read && read.scopeTexts ? previewScopesOf(undefined, parseTableScopeText(read.scopeTexts.get(String(sid))).scopes) : await launchScopesOf(req, warehouseId, undefined, sid);
    const basisOf = (read && read.basisOf) || new Map();
    const eligibleOf = (table) => {
      const key = `${table}|${JSON.stringify(scopes)}`;
      if (!basisOf.has(key)) {
        basisOf.set(key, (async () => {
          const asked = I.columnsStatement(table);
          const columns = GP.scopedColumns(await sqlRows(req.dbHost, req.dbToken, warehouseId, asked), scopes, table);
          const dateColumn = VY.dateColumnOf(columns);
          const made = GP.eligibleSql(table, dateColumn, scopes, dateColumn ? VY.isTextDate(columns, dateColumn) : false);
          return made ? (await readOrEmpty(made.sql, made.parameters))[0] || null : null;
        })().catch(() => null));
      }
      return basisOf.get(key);
    };
    const oneOf = async (id) => {
      const spec = specs.get(id);
      const resultTable = spec && spec.config && spec.config.result_table;
      const table = tables.get(id);
      if (!resultTable || I.resultTableNameError(resultTable) || !table) return null;
      const asked = `${resultTable}|${id}`;
      const batched = read && read.baselines ? read.baselines.get(`${I.plainTable(resultTable)}|${id}`) || null : undefined;
      if (batched === undefined && !basisOf.has(asked)) basisOf.set(asked, readOrEmpty(`SELECT records, kpi_name, kpi_direction FROM ${I.quoteTable(`${resultTable}_summary`)} WHERE use_case_id = :uc `
        + 'ORDER BY updated_at DESC NULLS LAST LIMIT 1', [{ name: 'uc', value: id, type: 'STRING' }]).catch(() => []));
      const summary = batched === undefined ? (await basisOf.get(asked))[0] : batched;
      const eligible = summary ? await eligibleOf(table) : null;
      if (!summary || !eligible) return null;
      // c28_nodate (REQ-558): no date column, or a text date where no value parses, gives no days: one assumed year scales the value.
      const days = Number(eligible.days) > 0 ? eligible.days : VY.periodOf(null).days;
      return VY.yearlyOf({ entries: measured[id].at_stake, sampled: summary.records, eligible: eligible.eligible, days,
        kpi: { name: summary.kpi_name, direction: summary.kpi_direction }, rule: spec.money && spec.money.rule });
    };
    const got = await mapLimit(ids, 4, oneOf);
    return Object.fromEntries(ids.map((id, i) => [id, got[i]]).filter(([, v]) => v));
  }

  app.get('/api/inspire/value/yearly', requireToken, async (req, res) => {
    try {
      const warehouseId = warehouseOf(req);
      const sid = sessionIdOf(req);
      const parsedDb = dbOf(req, splitInspireDatabase);
      return res.json({ use_cases: await measuredYearlyOf(req, warehouseId, sid, parsedDb), disclaimer: VALUE_DISCLAIMER.full });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/money/describe-value', requireToken, async (req, res) => {
    const token = req.dbToken;
    try {
      const text = String(req.body?.text ?? '').trim();
      const columns = Array.isArray(req.body?.columns) ? req.body.columns.map((c) => String(c)).slice(0, MD.COLUMN_LIMIT) : [];
      if (!text || text.length > MD.DESCRIBE_MAX_CHARS || !columns.length) throw I.badRequest('Describe how the value of each record works, in up to ' + MD.DESCRIBE_MAX_CHARS + ' characters, and name the table.');
      const endpoint = await appModelOf(req, token, {}, 'turn the description into a value; choose the value by hand');
      const messages = MD.describeMessages({ text, columns, currencyColumn: String(req.body?.currency_column ?? '') });
      const got = await invokeChatModel(chatCall(req, token), endpoint, { messages, max_tokens: FB.JSON_ANSWER_MAX_TOKENS });
      if (!got.ok) throw I.badRequest(`the model ${endpoint} did not answer: ${got.data.message || got.data.error || `HTTP ${got.status}`}`, 502);
      const described = MD.parseDescription(got.data, columns);
      if (described.problems.length) return res.status(422).json({ error: joinSentences(...described.problems), problems: described.problems, model: endpoint });
      return res.json({ value: described.value, explanation: described.explanation, model: endpoint });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/grouping/profile', requireToken, async (req, res) => {
    const token = req.dbToken;
    const stop = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) stop.abort();
    });
    let table = '';
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const days = GP.scopeDaysOf(req.body?.scope_days ?? req.query.scope_days);
      if (days === null) throw I.badRequest(`scope_days must be a whole number of days from 1 to ${GP.PROFILE_DAYS_MAX}.`);
      const groupBy = GR.groupByColumns(req.body?.group_by ?? req.query.group_by);
      const track = await appTokenOf(req);
      const [useCase, history, session] = await Promise.all([loadUseCase(req.dbHost, track, warehouseId, catalog, schema, sid, useCaseId),
        loadHistory(req.dbHost, track, warehouseId, catalog, schema, sid, useCaseId),
        fetchInspireSessionWidgetRow(req.dbHost, track, warehouseId, catalog, schema, sid)]);
      if (!useCase) throw I.badRequest(`No use case ${useCaseId} in this session.`, 404);
      const data = builtData(history);
      table = profiledTable(useCase, data, req.body?.table ?? req.query.table);
      const main = G.groupingMainTable(table);
      if (!main || !/^[^`]+\.[^`]+\.[^`]+$/.test(table)) {
        throw I.badRequest(`${String(useCase.use_case ?? '').trim() || 'This use case'} names no main table as catalog.schema.table, so go/inspire cannot read it for Data groups.`);
      }
      await refuseTableTypes(req, warehouseId, [table], { unknownType: true });
      // REQ-389: the profile reads through the Data step's choice when the wizard names one, else the Discover run's scope.
      const launchScopes = previewScopesOf(req.body?.table_scope ?? req.query.table_scope, parseTableScopeText(session?.table_scope).scopes);
      const options = (rowLimit) => ({ rowLimit, byteLimit: GP.PROFILE_BYTE_LIMIT, waitTimeout: '10s', signal: stop.signal });
      const rows = async (sql, parameters, rowLimit) => sqlResultToObjects(await executeSql(req.dbHost, token, warehouseId, sql, parameters, options(rowLimit)));
      let refusals = [];
      const view = await runWithRequestDeadline(async () => {
        const [cat, sch, tbl] = table.split('.');
        const columnsAsked = I.columnsStatement(table);
        const keysAsked = GP.keysStatement(cat, sch, tbl);
        const [allColumns, keyRows] = await Promise.all([I.readPickedTable(table, () => rows(columnsAsked.sql, columnsAsked.parameters, GP.PROFILE_META_ROWS)),
          rows(keysAsked.sql, keysAsked.parameters, GP.PROFILE_META_ROWS).catch((err) => {
            if (['SQL_DEADLINE', 'SQL_CANCELLED'].includes(err && err.code)) throw err;
            console.warn(`grouping profile: the declared keys of ${table} could not be read, so Data groups use no declared key: ${err.message}`);
            return [];
          })]);
        if (!allColumns.length) throw I.badRequest(`${U.runUnreadableTablesText([table])}.`, 403);
        const columns = GP.scopedColumns(allColumns, launchScopes, table);
        const scan = GP.scopedMain(main, launchScopes, table, columns.map((c) => c.column_name));
        const roles = data.column_roles && typeof data.column_roles === 'object' ? data.column_roles : {};
        const keys = GP.declaredKeys(keyRows);
        const saved = GP.savedJoins(useCase.table_joins, table);
        const joins = saved.length ? saved : keys.joins;
        const namedTime = GR.namedTimeColumn(roles, GP.eliteAssessmentOf(useCase.elite_assessment), table);
        const timeRefs = GR.timeRefsOf(namedTime, columns, joins);
        const linked = [...saved, ...keys.joins];
        const refs = [...new Set([...timeRefs, ...GR.joinedTables(linked)])];
        const tagsAsked = GP.tagsStatement([table, ...refs]);
        const readRefColumns = Promise.all(refs.map(async (ref) => {
          const asked = I.columnsStatement(ref);
          const found = await rows(asked.sql, asked.parameters, GP.PROFILE_META_ROWS).catch((err) => {
            if (['SQL_DEADLINE', 'SQL_CANCELLED'].includes(err && err.code)) throw err;
            console.warn(`grouping profile: the columns of ${ref} could not be read, so neither its dates nor its columns group ${table}: ${err.message}`);
            return [];
          });
          return [ref.toLowerCase(), found];
        }));
        const readTags = rows(tagsAsked.sql, tagsAsked.parameters, GP.PROFILE_META_ROWS).catch((err) => {
          if (['SQL_DEADLINE', 'SQL_CANCELLED'].includes(err && err.code)) throw err;
          console.warn(`grouping profile: the column tags of ${table} could not be read, so only column names mark personal columns: ${err.message}`);
          return [];
        });
        const [refPairs, tagRows] = await Promise.all([readRefColumns, readTags]);
        const refColumns = Object.fromEntries(refPairs);
        const tags = GP.columnTagsOf(tagRows);
        const timeSource = GR.timeSourceOf(namedTime, columns, joins, refColumns);
        const timed = GP.scopedTime(timeSource, launchScopes, table);
        const time = timed.time;
        const joinSplit = GP.splitJoined(GR.joinedCandidates(linked, refColumns, tags, timeSource && timeSource.via ? timeSource.via.table : ''), launchScopes, table);
        const joined = joinSplit.joined;
        refusals = [...(timed.refusal ? [timed.refusal] : []), ...joinSplit.refusals];
        const text = [useCase.use_case, useCase.statement, useCase.solution].map((v) => (v == null ? '' : String(v))).join(' ');
        const candidates = GR.groupingCandidates(columns, roles, table, { primary: keys.primary, joined, text, time: time ? time.column : '', tags })
          .filter((name) => !name.includes(',')).slice(0, GR.GROUP_PROFILED);
        const profiledJoined = joined.filter((c) => candidates.includes(c.name));
        const statsQuery = GP.statement(launchScopes, (ctx) => GP.statsSql(scan, candidates, time, days, profiledJoined, ctx), scan.parameters);
        const sampleQuery = candidates.length ? GP.statement(launchScopes, (ctx) => GP.sampleSql(scan, candidates, profiledJoined, ctx), scan.parameters) : null;
        const [statRows, sample] = await Promise.all([rows(statsQuery.sql, statsQuery.parameters, 1),
          sampleQuery ? rows(sampleQuery.sql, sampleQuery.parameters, GP.PROFILE_META_ROWS) : []]);
        const stats = statRows[0] || {};
        const picked = GP.profiledColumns(stats, candidates);
        const valuesQuery = picked.length ? GP.statement(launchScopes, (ctx) => GP.valuesSql(scan, picked, profiledJoined, ctx), scan.parameters) : null;
        const values = valuesQuery ? await rows(valuesQuery.sql, valuesQuery.parameters, GP.PROFILE_VALUE_ROWS) : [];
        const deep = GP.deepSuggestionOf(useCase);
        const draft = (paths) => GP.profileView({ table, technique: useCase.analytics_technique, kind: useCase.use_case_kind, columns, candidates, stats, sample, values, paths,
          time, days, joined: profiledJoined, deep: deep ? deep.columns : [], groupBy, readAt: new Date().toISOString(), subject: text });
        const pick = GP.moneySampleColumns(columns);
        const example = pick ? await rows(GP.moneySampleSql(scan, pick), scan.parameters, GP.MONEY_SAMPLE_ROWS) : [];
        const moneyColumns = (columns || []).map((c) => String(c.column_name ?? '')).filter(Boolean);
        const withExample = (view) => ({ ...view, money_columns: moneyColumns, money_sample: pick ? { ...pick, rows: example } : null });
        const first = draft(null);
        const grouped = GR.groupByColumns(first.groups_for);
        if (grouped.length < 2) return withExample(first);
        const pathsQuery = GP.statement(launchScopes, (ctx) => GP.pathsSql(scan, grouped, profiledJoined, ctx), scan.parameters);
        const paths = await rows(pathsQuery.sql, pathsQuery.parameters, GP.PROFILE_PATH_ROWS);
        return withExample(draft(paths));
      }, GP.PROFILE_MS);
      return res.json({ ...view, deep_suggestion: GP.deepSuggestionOf(useCase), refusals });
    } catch (err) {
      stop.abort();
      if (err && err.code === 'SQL_CANCELLED') return undefined;
      return sendError(res, sqlFailure(err, profileFailures(table || 'the use case table')));
    }
  });

  const useCaseAlerts = deps.useCaseAlerts || A.createUseCaseAlerts();

  function alertIo(req, warehouseId) {
    const who = A.personOf(req);
    return {
      who,
      io: {
        sp: (path, opts = {}) => jsonOf(dbFetch, req.dbHost, req.dbToken, path, opts),
        person: (path, opts = {}) => jsonOf(dbFetch, req.dbHost, who.token, path, opts),
        sql: who.token ? (warehouse, sql, parameters) => executeSql(req.dbHost, who.token, warehouse, sql, parameters) : null,
        host: String(req.dbHost || '').replace(/\/+$/, ''),
        link: A.inspireLink(req.headers),
        warehouse: warehouseId,
      },
    };
  }

  async function alertsFor(req, warehouseId, catalog, schema, sid, useCaseId, step, body) {
    const { who, io } = alertIo(req, warehouseId);
    if (step !== 'listing') A.requirePerson(who);
    const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
    io.useCase = () => loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
    return useCaseAlerts[step](history, useCaseId, io, who, body);
  }

  app.get('/api/inspire/implement/alerts', requireToken, async (req, res) => {
    let asked;
    try {
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      asked = [warehouseOf(req), catalog, schema, sessionIdOf(req), I.validateUseCaseId(q(req, 'use_case_id'))];
    } catch (err) {
      return sendError(res, err);
    }
    try {
      return res.json(await alertsFor(req, ...asked, 'listing'));
    } catch (err) {
      if (PM_ERROR.accessDenied(err)) return sendError(res, err);
      return res.json(A.unavailableListing(err));
    }
  });

  const alertStep = (step) => async (req, res) => {
    try {
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      res.json(await alertsFor(req, warehouseOf(req), catalog, schema, sessionIdOf(req), I.validateUseCaseId(q(req, 'use_case_id')), step,
        req.body || {}));
    } catch (err) {
      sendError(res, err);
    }
  };
  app.post('/api/inspire/implement/alerts/preview', requireToken, alertStep('preview'));
  app.post('/api/inspire/implement/alerts/save', requireToken, alertStep('save'));
  app.post('/api/inspire/implement/alerts/pause', requireToken, alertStep('pause'));
  app.post('/api/inspire/implement/alerts/delete', requireToken, alertStep('delete'));

  if (hostedRun && hostedRun.useAlerts) {
    hostedRun.useAlerts(async (req, entry, step, body) => {
      const at = entry.ctx || {};
      if (!at.warehouseId || !at.catalog || !at.schema || !isInt64Id(entry.session_id)) {
        throw Object.assign(new Error('go/inspire cannot tell which use case this page belongs to, so it cannot keep its alerts; open it from the Run tab'),
          { statusCode: 409 });
      }
      return alertsFor(req, at.warehouseId, at.catalog, at.schema, int64Id(entry.session_id), I.validateUseCaseId(entry.use_case_id), step, body);
    });
  }

  if (hostedRun && hostedRun.useDecisions) {
    hostedRun.useDecisions(async (req, entry) => {
      const at = entry.ctx || {};
      if (!at.warehouseId || !at.catalog || !at.schema || !isInt64Id(entry.session_id)) {
        throw Object.assign(new Error('go/inspire cannot tell which use case this page belongs to, so it records no decision on it; open it from the Run tab'),
          { statusCode: 409 });
      }
      const useCaseId = I.validateUseCaseId(entry.use_case_id);
      const history = await loadHistory(req.dbHost, req.dbToken, at.warehouseId, at.catalog, at.schema, int64Id(entry.session_id), useCaseId);
      const live = I.previousBuilt(history);
      const hosted = live ? I.hostedRecord(live) : null;
      if (!hosted || hosted.id !== entry.record.id || hosted.version !== entry.record.version) {
        throw Object.assign(new Error('this page is no longer the live page of its use case, so go/inspire records no decision on it; open it again from the Run tab'),
          { statusCode: 409 });
      }
      const resultTable = String((live.spec_json && live.spec_json.config && live.spec_json.config.result_table) || '').trim();
      if (!resultTable) {
        throw Object.assign(new Error('this MVP names no result table in its settings, so go/inspire cannot check which table its decisions belong to; '
          + 'pick the result table in Edit MVP and build it again'), { statusCode: 409 });
      }
      const token = (await appToken()) || '';
      if (!token) {
        throw Object.assign(new Error('go/inspire has no sign-in of its own here, so it cannot record decisions for this page; '
          + 'open the page from the go/inspire App in Databricks'), { statusCode: 503 });
      }
      return { result_table: resultTable, writer: { token, warehouse: at.warehouseId } };
    });
  }

  async function controlContext(req) {
    const sid = sessionIdOf(req);
    const warehouseId = warehouseOf(req);
    const { catalog, schema } = dbOf(req, splitInspireDatabase);
    const asked = I.validateUseCaseId(q(req, 'use_case_id'));
    const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, asked);
    const useCaseId = savedIdOf(history, asked); // REQ-569: the control log, the cache key and the asset tags hold the saved id
    const stalled = await stalledOf(req, C.newestVersions(history)[0]);
    const targets = C.controlTargets(history, stalled);
    return {
      sid, warehouseId, catalog, schema, useCaseId, history, targets,
      key: `${req.dbHost}|${catalog}.${schema}|${sid}|${useCaseId}|${targets.build || ''}`,
      logTable: C.controlLogTableName(catalog, schema),
    };
  }

  async function sharedOf(req, ctx) {
    try {
      const table = I.implementTableName(ctx.catalog, ctx.schema);
      const rows = await implementRows(req.dbHost, req.dbToken, ctx.warehouseId, table, (existing) => I.implementRegistryStatement(table, existing));
      return { shared: I.sharedHolders(rows, { sessionId: ctx.sid, useCaseId: ctx.useCaseId }), shared_error: '' };
    } catch (err) {
      return { shared: null, shared_error: err.message };
    }
  }

  app.get('/api/inspire/implement/live', requireToken, async (req, res) => {
    try {
      const ctx = await controlContext(req);
      const live = await liveCache.get(ctx.key, async () => {
        const paths = C.livePaths(ctx.targets);
        const names = Object.keys(paths);
        // REQ-409: the job and its runs are the installed job's (run-as mode): read with the App's token when the job is an installed one.
        const jobTok = req.dbToken;
        const got = await Promise.all(names.map((name) => jsonOf(dbFetch, req.dbHost, name === 'job' || name === 'runs' ? jobTok : req.dbToken, paths[name])));
        let actions = [];
        if (!((missingControlLogs.get(ctx.logTable) || 0) > Date.now())) {
          try {
            // REQ-569: actions are logged under the id the build history holds; only an id the history does not hold tries the other form.
            const readLog = (id) => sqlRows(req.dbHost, req.dbToken, ctx.warehouseId, C.controlLogSelect(ctx.logTable, { sessionId: ctx.sid, useCaseId: id }));
            const held = (ctx.history || []).some((r) => sameUseCaseId((r && r.use_case_id) ?? '', ctx.useCaseId));
            actions = held ? await readLog(ctx.useCaseId) : await eitherIdRows(ctx.useCaseId, readLog);
            missingControlLogs.delete(ctx.logTable);
          } catch (err) {
            if (!isMissingTableError(err)) throw err;
            missingControlLogs.set(ctx.logTable, Date.now() + C.CONTROL_LOG_MISSING_MS);
          }
        }
        const { shared, shared_error: sharedError } = await sharedOf(req, ctx);
        return {
          targets: ctx.targets,
          assets: C.liveStatus(ctx.targets, Object.fromEntries(names.map((name, i) => [name, got[i]])),
            { useCaseId: ctx.useCaseId, sessionId: ctx.sid, history: ctx.history }),
          actions,
          shared,
          shared_error: sharedError,
          checked_at: new Date().toISOString(),
        };
      });
      res.json(live);
    } catch (err) {
      sendError(res, err);
    }
  });

  const ownedControlLogs = new Set();

  async function alignControlLogOwner(req, ctx) {
    if (ownedControlLogs.has(ctx.logTable)) return '';
    try {
      const rows = await I.readPickedTable(ctx.logTable, () => sqlRows(req.dbHost, req.dbToken, ctx.warehouseId, C.controlLogOwnerSql(ctx.catalog, ctx.schema)));
      const fix = C.controlLogOwnerFix(rows, ctx.logTable);
      if (fix) await executeSql(req.dbHost, req.dbToken, ctx.warehouseId, fix);
      ownedControlLogs.add(ctx.logTable);
      return '';
    } catch (e) {
      console.warn(`implement control log owner change failed: ${e.message}`);
      return `${C.CONTROL_LOG_TABLE} keeps the App as its owner, so only the App can read it: ${e.message}`;
    }
  }

  app.post('/api/inspire/implement/control', requireToken, async (req, res) => {
    try {
      const asset = q(req, 'asset');
      const action = q(req, 'action');
      const ctx = await controlContext(req);
      const id = C.controlTarget(asset, ctx.targets);
      const known = Object.hasOwn(C.CONTROL_ACTIONS, asset) && Object.hasOwn(C.CONTROL_ACTIONS[asset], action);
      const phrase = known ? C.controlPhrase(C.CONTROL_ACTIONS[asset][action]) : `act on the ${asset === 'job' ? 'job' : I.IMPLEMENT_OUTPUT_LABELS[asset] || asset}`;
      const latest = ctx.history[0] || {};
      if (asset !== 'build' && I.IMPLEMENT_ACTIVE_STATUSES.includes(latest.status)) {
        throw I.badRequest(`spec v${latest.spec_version} is still ${latest.status}; ${phrase} after it finishes, or stop the build first`, 409);
      }
      // Who may cancel stays as it is (C.ownerProblem); only the read of a build's run takes the run token (REQ-409).
      const owner = await jsonOf(dbFetch, req.dbHost, await controlTokenOf(req, ctx, asset, id), C.ownerCheckPath(asset, id));
      const problem = C.ownerProblem(asset, owner, { useCaseId: ctx.useCaseId, sessionId: ctx.sid, history: ctx.history });
      if (problem) throw I.badRequest(`go/inspire did not ${phrase}: ${problem}`, 409);
      const label = C.controlAction(asset, action);
      if (C.SHARED_CONTROL_ASSETS.includes(asset) && q(req, 'confirm_shared') !== 'true') {
        const { shared, shared_error: sharedError } = await sharedOf(req, ctx);
        const sharing = C.sharedControlProblem(asset, action, id, shared, sharedError);
        if (sharing) throw I.badRequest(`go/inspire did not ${C.controlPhrase(label)}: ${sharing}`, 409);
      }
      const spec = latest.spec_json ? I.validateImplementSpec(latest.spec_json).spec : null;
      const request = C.controlRequest(asset, action, id, { warehouseId: spec && spec.config.warehouse_id });
      await executeSql(req.dbHost, req.dbToken, ctx.warehouseId, C.controlLogCreateSql(ctx.logTable));
      missingControlLogs.delete(ctx.logTable);
      const ownerError = await alignControlLogOwner(req, ctx);
      const person = await personOf(req);
      if (C.isRunStop(asset, action)) {
        // REQ-231: the person is recorded before the run is cancelled. If the record cannot be written, nothing is cancelled.
        if (!String(person.username || '').trim()) throw I.badRequest(`go/inspire did not ${phrase}: go/inspire cannot tell who is stopping it`, 409);
        const recorded = C.controlLogInsert(ctx.logTable, { sessionId: ctx.sid, useCaseId: ctx.useCaseId, asset, assetId: id, action, result: 'requested', message: `${label} requested by ${person.username} from the Build page`, actedBy: person.username });
        try {
          await executeSql(req.dbHost, req.dbToken, ctx.warehouseId, recorded.sql, recorded.parameters);
        } catch (e) {
          throw I.badRequest(`go/inspire did not ${phrase}: it could not record who stopped it in ${C.CONTROL_LOG_TABLE} (${e.message})`, 502);
        }
      }
      // REQ-409: a build's run is cancelled or read with the App's token when it is an installed job's run (run-as mode only).
      const callToken = await controlTokenOf(req, ctx, asset, id);
      const got = await jsonOf(dbFetch, req.dbHost, callToken, request.path,
        { method: request.method, ...(request.body ? { body: jsonWithInt64Ids(request.body, request.int64 || []) } : {}) });
      const failure = got.ok ? '' : String((got.data && (got.data.message || got.data.error || got.data.raw)) || `HTTP ${got.status}`);
      const message = got.ok ? `${label}: done` : `${label} failed: ${failure}`;
      const insert = C.controlLogInsert(ctx.logTable, {
        sessionId: ctx.sid, useCaseId: ctx.useCaseId, asset, assetId: id, action, result: got.ok ? 'done' : 'failed', message, actedBy: person.username,
      });
      let auditError = '';
      try {
        await executeSql(req.dbHost, req.dbToken, ctx.warehouseId, insert.sql, insert.parameters);
      } catch (e) {
        auditError = `the action was not recorded in ${C.CONTROL_LOG_TABLE}: ${e.message}`;
        console.warn(`implement control audit write failed: ${e.message}`);
      }
      if (ownerError) auditError = [auditError, ownerError].filter(Boolean).join('; ');
      liveCache.forget(ctx.key);
      if (!got.ok) throw I.badRequest(message, got.status >= 400 && got.status < 500 ? got.status : 502);
      res.json({ ok: true, asset, action, asset_id: id, message, audit_error: auditError });
    } catch (err) {
      sendError(res, err);
    }
  });

  async function alignJobSettings(host, token, jobId) {
    const refused = (err) => ({ ok: false, status: 0, data: { message: err.message } });
    const reason = (got) => got.data.message || got.data.error_code || `HTTP ${got.status}`;
    const job = await jsonOf(dbFetch, host, token, `/api/2.1/jobs/get?job_id=${jobId}`).catch(refused);
    if (!job.ok) return inspireJobEnvironmentWarning(jobId, { reason: reason(job) });
    const change = inspireJobEnvironmentChange(job.data.settings);
    const tagged = inspireJobTestTagChange(job.data.settings);
    if (!change && !tagged) return '';
    const update = { job_id: jobId, new_settings: change ? { environments: change.environments } : {} };
    if (tagged && Object.keys(tagged.tags).length) update.new_settings.tags = tagged.tags;
    if (tagged && !tagged.to) update.fields_to_remove = ['tags'];
    const updated = await jsonOf(dbFetch, host, token, '/api/2.1/jobs/update', {
      method: 'POST',
      body: jsonWithInt64Ids(update, ['job_id']),
    }).catch(refused);
    if (updated.ok) return '';
    return joinSentences(change && inspireJobEnvironmentWarning(jobId, { from: change.from, reason: reason(updated) }),
      tagged && inspireJobTestTagWarning(jobId, { ...tagged, reason: reason(updated) }));
  }

  app.post('/api/inspire/implement/rerun', requireToken, async (req, res) => {
    try {
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const useCaseId = I.validateUseCaseId(q(req, 'use_case_id'));
      const history = await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      const latest = history[0];
      if (!latest || !latest.job_id) {
        const err = new Error('this use case has no Implement job to re-run yet');
        err.statusCode = 400;
        throw err;
      }
      const carried = I.customSqlProblems(latest.spec_json?.config?.widgets);
      if (carried.length) throw I.badRequest(`${carried.join('; ')}. Build this use case again to re-run it.`);
      const widgets = I.rerunWidgets(history);
      const overrides = I.rerunOverrides(req.body?.overrides);
      const notebookParams = I.rerunParams(widgets.map((w) => w.name), overrides);
      const overrideIssues = I.widgetProblems(widgets, overrides);
      if (overrideIssues.length) throw I.badRequest(`widget values are out of range: ${overrideIssues.join('; ')}`);
      const useCase = await loadUseCase(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId);
      await refuseUnreadableSources(req, latest.spec_json, useCase);
      await refuseMissingSources(req, warehouseId, latest.spec_json, useCase);
      const jobId = requireInt64Id(latest.job_id, 'job_id');
      const warning = await alignJobSettings(req.dbHost, req.dbToken, jobId);
      const viewer = await grantJobViewer(dbFetch, req.dbHost, req.dbToken, jobId, (await personOf(req)).username);
      const resp = await dbFetch(req.dbHost, req.dbToken, '/api/2.1/jobs/run-now', {
        method: 'POST',
        body: jsonWithInt64Ids({ job_id: jobId, notebook_params: notebookParams, only: [I.IMPLEMENT_NOTEBOOK_TASK_KEY] }, ['job_id']),
      });
      const text = await resp.text();
      let data = {};
      try { data = parseExactJson(text); } catch { data = { raw: text }; }
      if (!resp.ok) {
        const err = new Error(data.message || data.error || text);
        err.statusCode = resp.status;
        throw err;
      }
      rememberViewer(data.run_id, viewer);
      res.json({
        run_id: data.run_id,
        job_id: latest.job_id,
        job_run_url: databricksJobRunUrl(req.dbHost, latest.job_id, data.run_id),
        notebook_params: notebookParams,
        ...(warning ? { warning } : {}),
        viewer_granted: viewer.granted,
        ...(viewer.note ? { viewer_note: viewer.note } : {}),
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // FX-115 (REQ-503): the two routes behind the Strategy Docs wizard. The browser makes every file; the App saves it into the run's own Assets
  // folder with its own token (the check is docFileProblem), and translates the selected use case texts through the App's model.
  const DOC_LANGUAGE = /^[\p{L}][\p{L} ()\-]{0,59}$/u;
  const DOC_TEXT_KEYS = 2000;
  const DOC_TEXT_CHARS = 20000;
  const DOC_BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
  // RC7W-W5-05: one run's saves go one at a time; parallel saves raced on the folder create and on the docs_generated_at column and update.
  const docSaveTail = new Map();
  const oneSavePerRun = (sid, work) => {
    const run = (docSaveTail.get(sid) || Promise.resolve()).then(work);
    const tail = run.catch(() => {});
    docSaveTail.set(sid, tail);
    tail.then(() => { if (docSaveTail.get(sid) === tail) docSaveTail.delete(sid); });
    return run;
  };

  app.post('/api/inspire/docs/save', requireToken, async (req, res) => {
    try {
      const token = appReadToken(req);
      const sid = sessionIdOf(req);
      const warehouseId = warehouseOf(req);
      const { catalog, schema } = dbOf(req, splitInspireDatabase);
      const encoded = String(req.body?.content_base64 || '');
      if (!DOC_BASE64.test(encoded)) throw I.badRequest('content_base64 must be base64.');
      const bytes = Buffer.from(encoded, 'base64');
      const folder = String(req.body?.folder || '');
      const name = String(req.body?.name || '');
      // REQ-511: the use cases this file covers; a bad id is refused before the file is saved.
      const rawIds = req.body?.use_case_ids;
      if (rawIds != null && (!Array.isArray(rawIds) || rawIds.length > 5000 || rawIds.some((x) => typeof x !== 'string' || !I.IMPLEMENT_USE_CASE_ID_RE.test(x)))) throw I.badRequest(USE_CASE_ID_SHAPE);
      const useCaseIds = [...new Set(rawIds || [])];
      const session = await loadSession(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid);
      const refused = docFileProblem({ generationPath: session && session.generation_path, folder, name, bytes });
      if (refused) throw I.badRequest(refused.error, refused.status);
      // REQ-621: a run's documents go into their own docs_<session id> folder, so a listing of the business folder can tell runs apart.
      const dir = `${folder.trim().split('/').filter((x) => x && x !== '.').join('/')}/docs_${sid}`;
      let target = `/${dir}/${name}`;
      const writeTo = async () => {
        const volume = target.startsWith('/Volumes/');
        const refuseDocSave = async (resp, lead) => {
          const why = await resp.text().catch(() => '');
          // REQ-620: the 403 the browser sees is the same for every refusal, so the workspace's own answer goes to the App log.
          if (PM_ERROR.accessDenied(why)) {
            console.warn(`docs/save: the workspace refused ${lead} for ${target.replace(/\/[^/]+$/, '')} (HTTP ${resp.status}): ${why.slice(0, 300)}`);
            throw Object.assign(new Error('The App cannot write into this run’s Documents folder.'), { statusCode: 403 });
          }
          let detail = '';
          try { detail = String(parseExactJson(why).message || '').slice(0, 200); } catch { /* not JSON */ }
          throw I.badRequest(`${lead} (HTTP ${resp.status}${detail ? `: ${detail}` : ''}).`, 502);
        };
        if (volume) {
          const made = await dbFetch(req.dbHost, token, `/api/2.0/fs/directories${target.replace(/\/[^/]+$/, '').split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT' });
          if (!made.ok) await refuseDocSave(made, 'The Documents folder could not be created');
        }
        else {
          // REQ-620: a refused folder create used to be ignored, so the import after it failed with a bare 404; the folder create's own answer is the cause.
          const made = await dbFetch(req.dbHost, token, '/api/2.0/workspace/mkdirs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: target.replace(/\/[^/]+$/, '') }) });
          if (!made.ok) await refuseDocSave(made, 'The Documents folder could not be created');
        }
        const saved = volume
          ? await dbFetch(req.dbHost, token, `/api/2.0/fs/files${target.split('/').map(encodeURIComponent).join('/')}?overwrite=true`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes })
          : await dbFetch(req.dbHost, token, '/api/2.0/workspace/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: target, format: 'AUTO', content: encoded, overwrite: true }) });
        if (!saved.ok) await refuseDocSave(saved, 'The file could not be saved');
      };
      const appFolder = String(process.env.NOTEBOOK_PATH || '').trim().replace(/\/[^/]*$/, '');
      await oneSavePerRun(String(sid), async () => {
        try { await writeTo(); } catch (err) {
          // REQ-1374: the person's run folder can refuse the App's identity; the App's own `mvp` folder is the one the installer always grants it.
          if (err.statusCode !== 403 || !appFolder) throw err;
          target = `${appFolder}/mvp/docs_${sid}/${name}`;
          await writeTo();
        }
        if (useCaseIds.length) {
          const table = `\`${catalog}\`.\`${schema}\`.\`__inspire_usecases\``;
          const parameters = [{ name: 'sid', value: String(sid), type: 'STRING' }, { name: 'ids', value: JSON.stringify(useCaseIds), type: 'STRING' }];
          if (!(await implementColumnsOf(req.dbHost, req.dbToken, warehouseId, table)).has('docs_generated_at')) await ensureTableColumns(req.dbHost, req.dbToken, warehouseId, table, [['docs_generated_at', 'TIMESTAMP']]);
          await executeSql(req.dbHost, req.dbToken, warehouseId, `UPDATE ${table} SET docs_generated_at = current_timestamp() WHERE session_id = CAST(:sid AS BIGINT) AND id IN (SELECT explode(from_json(:ids, 'array<string>')))`, parameters);
        }
      });
      return res.json({ path: target, name, size: bytes.length, ...(useCaseIds.length ? { use_case_ids: useCaseIds } : {}) });
    } catch (err) {
      return sendError(res, err);
    }
  });

  app.post('/api/inspire/docs/translate', requireToken, async (req, res) => {
    try {
      appReadToken(req);
      sessionIdOf(req);
      const language = String(req.body?.language || '').trim();
      if (!DOC_LANGUAGE.test(language)) throw I.badRequest('language must be a language name, such as Arabic.');
      const texts = req.body?.texts;
      const keys = texts && typeof texts === 'object' && !Array.isArray(texts) ? Object.keys(texts) : [];
      if (!keys.length) throw I.badRequest('texts must name at least one text to translate.');
      if (keys.length > DOC_TEXT_KEYS) throw I.badRequest(`texts has more than ${DOC_TEXT_KEYS} entries.`);
      if (keys.some((k) => typeof texts[k] !== 'string')) throw I.badRequest('every text must be a string.');
      if (keys.some((k) => texts[k].length > DOC_TEXT_CHARS)) throw I.badRequest(`a text is over ${DOC_TEXT_CHARS} characters.`, 413);
      // C28 (REQ-572): English with no vibe is the source as it is; English with a vibe is one rewrite in the person's voice, like any other language.
      const english = /^english$/i.test(language);
      const vibe = DT.vibeLine(req.body?.vibe);
      if (english && !vibe) return res.json({ language, texts });
      const system = `${english ? 'You rewrite short business texts in English, following the direction below. Reply with one JSON object that has exactly the same keys as the input, each value the rewritten text. Keep every number, name, product name, acronym and {0}-style placeholder exactly as it is.'
        : `You translate short business texts into ${language}. Reply with one JSON object that has exactly the same keys as the input, each value the translation of that text. Keep names, numbers, product names and acronyms as they are.`} If the user's input names a wording or term to use, that explicit input wins.${vibe} Reply with JSON only.`;
      // RC7-B-09: the texts go in chunks; a chunk whose reply holds nothing usable is asked once more; a key still without a translation keeps
      // its source text and is named in `untranslated`, so one bad reply never fails the file.
      const out = {};
      const untranslated = [];
      let reached = false;
      for (const chunk of DT.chunkTexts(texts)) {
        const chunkKeys = Object.keys(chunk);
        const messages = [
          { role: 'system', content: system },
          { role: 'user', content: JSON.stringify(chunk) },
        ];
        let got = {};
        for (let attempt = 0; attempt < 2 && !Object.keys(got).length; attempt += 1) {
          const asked = await askChatModelOnce(req, messages, FB.JSON_ANSWER_MAX_TOKENS);
          if (!asked.got) {
            if (!reached && !english) throw I.badRequest(`No model could translate: ${asked.reason}`, 503);
            continue; // English keeps its deterministic text when the model cannot be reached
          }
          reached = true;
          got = DT.readTranslations(FB.replyContent(asked.got.data), chunkKeys); // C70: a model's content may be a list of parts (reasoning block, then text)
        }
        for (const k of chunkKeys) {
          if (typeof got[k] === 'string') out[k] = got[k];
          else { out[k] = texts[k]; untranslated.push(k); }
        }
      }
      return res.json({ language, texts: out, ...(untranslated.length ? { untranslated } : {}) });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // C28 (REQ-571): the story of one use case as an infographic. The model picks the scenario and writes the slot text; the reply is validated
  // (lib/infographicPick.mjs, shared with the browser), junk is asked once more, then answered 200 with the use case's own pick (source 'fallback'); the browser then draws its richer fallback.
  app.post('/api/inspire/docs/infographic-pick', requireToken, async (req, res) => {
    try {
      appReadToken(req);
      sessionIdOf(req);
      const IG = await infographicPick();
      const useCase = req.body?.use_case;
      if (!useCase || typeof useCase !== 'object' || Array.isArray(useCase)) throw I.badRequest('use_case must be an object.');
      if (typeof useCase.Name !== 'string' || !useCase.Name.trim()) throw I.badRequest('use_case needs a Name.');
      if (IG.STORY_FIELDS.some((k) => useCase[k] != null && (typeof useCase[k] !== 'string' || useCase[k].length > DOC_TEXT_CHARS))) throw I.badRequest('use_case fields must be short texts.');
      const vibe = req.body?.vibe;
      if (vibe != null && (typeof vibe !== 'string' || vibe.length > 2000)) throw I.badRequest('vibe must be text of at most 2000 characters.');
      const scenario = req.body?.scenario || '';
      if (scenario && !IG.SCENARIO_IDS.includes(scenario)) throw I.badRequest(`scenario must be one of ${IG.SCENARIO_IDS.join(', ')}.`);
      const orientation = req.body?.orientation || '';
      if (orientation && !['landscape', 'portrait'].includes(orientation)) throw I.badRequest('orientation must be landscape or portrait.');
      const messages = IG.buildMessages({ useCase, vibe: (vibe || '').trim(), scenario, orientation });
      let reached = false; let maxTokens = FB.JSON_ANSWER_MAX_TOKENS;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        // C70-INFOGRAPHIC-502: a reasoning model's thinking counts against max_tokens and cut the JSON (finish_reason length, empty or half a
        // reply: 2 of 6 live runs). Picking a concept needs no deep reasoning: reasoning_effort low (`low`, for the families that take it), and a
        // reply cut by the limit is asked again with four times the room (the same prompt would be cut the same way).
        const asked = await askChatModelOnce(req, messages, maxTokens, true);
        if (!asked.got) {
          if (!reached) throw I.badRequest(`No model could design the infographic: ${asked.reason}`, 503);
          continue;
        }
        reached = true;
        const choice = asked.got.data && asked.got.data.choices && asked.got.data.choices[0];
        if (choice && choice.finish_reason === 'length') maxTokens = FB.JSON_ANSWER_MAX_TOKENS * 4;
        // C70-INFOGRAPHIC-502 (root cause): a Claude endpoint answers with a LIST of parts (a reasoning block, then the text, fenced); indexOf on that
        // list found no '{' so every valid pick was read as nothing. FB.replyContent joins the text parts.
        for (const obj of jsonObjectsIn(FB.replyContent(asked.got.data))) {
          const pick = IG.validatePick(obj, scenario);
          if (pick) return res.json({ pick, source: 'model' });
        }
      }
      // C70-INFOGRAPHIC-502: a model that fails twice gives the page the use case's own pick (200), never a 502 and never a blank.
      return res.json({ pick: IG.fallbackFromUseCase(useCase, scenario), source: 'fallback' });
    } catch (err) {
      return sendError(res, err);
    }
  });

  return { loadHistory, measuredYearlyOf, pinTarget };
}

module.exports = { jsonOf, registerImplementRoutes };
