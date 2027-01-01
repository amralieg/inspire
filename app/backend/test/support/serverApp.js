const http = require('node:http');
process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '0'; // the value totals keep an answer for a short TTL in the App; tests read the live state
const { HOST } = require('./testHost'); // sync Q-C22-5
const { folderAnswer, folderModel } = require('./workspaceFolders');
const { BELOW_BAR_ELITE_STATUSES, HIGH_PRIORITY_SQL, MEETS_BAR_SQL } = require('../../lib/reviewFigures');
const { rowsMatching } = require('./sqlRule');

const APP_NAME = 'inspire-test-app';
const APP_SP = 'app-sp-client-id';
const APP_TOKEN = 'app-sp-token';
const PERSON_TOKEN = 'person-token';
const APP_DB = 'main.inspire';
const APP_WAREHOUSE = 'wh1';

const ENV = {
  NODE_ENV: 'production',
  DATABRICKS_HOST: 'https://workspace.example.com',
  DATABRICKS_CLIENT_ID: APP_SP,
  DATABRICKS_CLIENT_SECRET: 'app-sp-secret',
  DATABRICKS_APP_NAME: APP_NAME,
  INSPIRE_DATABASE: APP_DB,
  INSPIRE_WAREHOUSE_ID: APP_WAREHOUSE,
  NOTEBOOK_PATH: '/Shared/inspire-test-app/dbx_inspire_ai_agent',
  INSPIRE_AUTO_SETUP: 'true',
};

const state = {
  logs: [],
  managers: [],
  managerGroups: [],
  personGroups: [],
  aclStatus: 200,
  launchers: {},
  sessionLaunchers: {},
  history: [],
  calls: [],
};

function reset(overrides = {}) {
  if (started) require('../../server').forgetSessionChecks();
  Object.assign(state, {
    managers: [], managerGroups: [], personGroups: [], aclStatus: 200, personAppsScope: true, launchers: {}, sessionLaunchers: {}, history: [], calls: [],
    launches: [], profiles: [], profileLinks: [], knownSessions: [], ledgerSessions: [], nextRunId: 501, holdFetch: null, jobCreateDelayMs: 0, createFailure: '', sessionRows: {}, groupParents: {}, indirectGroups: [], conflictOn: null, ucSchemas: null, ucTables: null, gatewayModelIds: null, gatewayChat: null,
    createdJob: null, runPlanRows: [], respond: null, sqlHook: null, modelReply: null, modelRateLimited: false, profileTablesMissing: false, presentPaths: [], notebookObjects: [], statusErrors: {}, catalogPaths: {}, catalogReasons: {}, catalogColumnMissing: false, catalogQueryError: '', runJobs: {}, jobsById: {}, runStates: null, runViewDenied: null, exportDenied: false, runOutputs: null, sessionList: [], usecases: [], usecaseColumns: null, tableColumns: {}, files: {}, sessionBusiness: {},
    ...folderModel({ folders: { '/Shared/demos': { id: 7, writers: '*' } } }),
  }, overrides);
}

function sqlResult(columns, rows) {
  return { statement_id: 's1', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) } },
    result: { data_array: rows } };
}

function paramOf(body, name) {
  return ((body.parameters || []).find((p) => p.name === name) || {}).value;
}

const USECASE_RULE_COLUMNS = ['inspire_score', 'quality_score', 'priority_score', 'elite_status', 'business_domain'];
const HISTORY_COLUMNS = ['session_id', 'use_case_id', 'spec_version', 'status', 'created_by', 'spec_json', 'built_framing', 'job_id', 'genie_widgets'];

function answerSql(body) {
  const sql = String(body.statement || '');
  // c33: sqlHook(sql, body) answers a statement a test owns (return a sqlResult(...) or a FAILED body); null falls through to the rules below.
  const hooked = state.sqlHook ? state.sqlHook(sql, body) : null;
  if (hooked) return hooked;
  // c37b: a minimal __inspire_run_plans store (insert, status update, select) so a launch through the run plans reads back what it wrote.
  if (/__inspire_run_plans/.test(sql) && /^\s*(INSERT|UPDATE|SELECT|WITH)\b/i.test(sql)) {
    const cols = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
    const val = (n) => ((body.parameters || []).find((p) => p.name === n) || {}).value;
    if (/^\s*INSERT/i.test(sql)) { for (let i = 0; val(`plan_id${i}`) !== undefined; i += 1) state.runPlanRows.push(Object.fromEntries(cols.map((c) => [c, c === 'job_run_id' ? null : c === 'updated_at' ? new Date().toISOString() : val(`${c}${i}`) ?? null]))); return sqlResult(['num_affected_rows'], [['1']]); }
    if (/^\s*UPDATE/i.test(sql)) { const row = state.runPlanRows.find((r) => r.plan_id === val('plan_id')); if (row) for (const k of ['status', 'job_run_id', 'launch_json']) if (val(k) !== undefined) row[k] = val(k); return sqlResult(['num_affected_rows'], [[row ? '1' : '0']]); }
    return sqlResult(cols, state.runPlanRows.map((r) => cols.map((c) => r[c])));
  }
  const conflict = state.conflictOn ? state.conflictOn(sql) : '';
  if (conflict) return { statement_id: 's1', status: { state: 'FAILED', error: { message: conflict } } };
  // SEC-02: a session whose scope this test did not seed reads as one table the person can read, so the session check lets them in.
  if (/__inspire_session/.test(sql) && /\bschemas_str, tables_str FROM\b/.test(sql) && /session_id (=|IN)/.test(sql)) {
    const ids = ((/session_id (?:=|IN) \(?([\d, ]+)\)?/.exec(sql) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean);
    return sqlResult(['session_id', 'catalogs', 'schemas_str', 'tables_str'], ids.map((id) => [id, '', '', 'main.s.t']));
  }
  if (/LIMIT 0\s*$/.test(sql) && !/__inspire_/.test(sql)) return sqlResult(['x'], []);
  if (/^\s*SELECT catalog_json_path\b/i.test(sql)) {
    if (state.catalogQueryError) return { statement_id: 's1', status: { state: 'FAILED', error: { message: state.catalogQueryError } } };
    if (state.catalogColumnMissing) return { statement_id: 's1', status: { state: 'FAILED', error: { message: '[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column with name `catalog_json_path` cannot be resolved.' } } };
    const sid = (sql.match(/session_id = (\d+)/) || [])[1];
    const value = Object.hasOwn(state.catalogPaths || {}, sid) ? state.catalogPaths[sid] : undefined;
    const reason = (state.catalogReasons || {})[sid] || null;
    return sqlResult(['catalog_json_path', 'catalog_json_reason'], value === undefined ? [] : [[value, reason]]);
  }
  // Before the first save the profile tables do not exist: a metadata read finds neither, and a read or write of one fails as Databricks does.
  if (/information_schema\.tables/i.test(sql) && /table_name IN \(:profile/.test(sql)) {
    const present = state.profileTablesMissing ? [] : ['__inspire_profile', '__inspire_profile_link'];
    return sqlResult(['table_name'], present.map((name) => [name]));
  }
  if (state.profileTablesMissing && /__inspire_profile/.test(sql) && !/^\s*CREATE TABLE\b/i.test(sql)) {
    return { statement_id: 's1', status: { state: 'FAILED', error: { message: '[TABLE_OR_VIEW_NOT_FOUND] The table or view cannot be found. Verify the spelling.' } } };
  }
  // Business profiles (REQ-364 to REQ-366): the profile table and its run links, kept in state.profiles and state.profileLinks.
  if (/^\s*CREATE TABLE IF NOT EXISTS\b/i.test(sql) && sql.includes('__inspire_profile')) return sqlResult(['ok'], []);
  if (/^\s*INSERT INTO\b/i.test(sql) && sql.includes('__inspire_profile_link')) {
    const row = Object.fromEntries((body.parameters || []).map((p) => [p.name, p.value]));
    state.profileLinks.push({ ...row, linked_at: String(state.profileLinks.length + 1) });
    return sqlResult(['num_inserted_rows'], [['1']]);
  }
  if (/^\s*INSERT INTO\b/i.test(sql) && sql.includes('__inspire_profile')) {
    const row = Object.fromEntries((body.parameters || []).map((p) => [p.name, p.value]));
    state.profiles.push({ ...row, created_by: row.by, updated_by: row.by, updated_at: '2026-11-16T09:00:00Z' });
    return sqlResult(['num_inserted_rows'], [['1']]);
  }
  if (/^\s*UPDATE\b/i.test(sql) && sql.includes('__inspire_profile')) {
    const row = Object.fromEntries((body.parameters || []).map((p) => [p.name, p.value]));
    const saved = state.profiles.find((p) => p.profile_id === row.profile_id);
    if (saved) Object.assign(saved, { name: row.name, business_name: row.business_name, spec_json: row.spec_json, updated_by: row.by, updated_at: '2026-11-16T10:00:00Z' });
    return sqlResult(['num_affected_rows'], [[saved ? '1' : '0']]);
  }
  if (/^\s*SELECT CAST\(l\.session_id AS STRING\)/.test(sql) && sql.includes('__inspire_profile_link')) {
    const db = paramOf(body, 'inspire_database');
    const asked = (body.parameters || []).filter((p) => /^s\d+$/.test(p.name)).map((p) => p.value);
    const rows = state.profileLinks.filter((l) => l.inspire_database === db && asked.includes(l.session_id)).slice().reverse()
      .map((l) => {
        const profile = state.profiles.find((p) => p.profile_id === l.profile_id);
        return profile ? [l.session_id, l.profile_id, profile.name] : null;
      }).filter(Boolean);
    return sqlResult(['session_id', 'profile_id', 'profile_name'], rows);
  }
  if (/^\s*SELECT profile_id FROM\b/i.test(sql) && sql.includes('__inspire_profile')) {
    const name = String(paramOf(body, 'name') || '').toLowerCase();
    return sqlResult(['profile_id'], state.profiles.filter((p) => String(p.name).toLowerCase() === name).map((p) => [p.profile_id]));
  }
  if (/^\s*SELECT profile_id, name, business_name, spec_json\b/.test(sql) && sql.includes('__inspire_profile')) {
    const id = paramOf(body, 'profile_id');
    return sqlResult(['profile_id', 'name', 'business_name', 'spec_json', 'created_by', 'created_at', 'updated_by', 'updated_at'],
      state.profiles.filter((p) => p.profile_id === id).map((p) => [p.profile_id, p.name, p.business_name, p.spec_json, p.created_by, p.created_at ?? null, p.updated_by, p.updated_at]));
  }
  if (/^\s*SELECT profile_id, name, business_name, created_by\b/.test(sql) && sql.includes('__inspire_profile')) {
    const business = paramOf(body, 'business_name');
    const rows = state.profiles.filter((p) => !business || String(p.business_name).toLowerCase() === String(business).toLowerCase());
    return sqlResult(['profile_id', 'name', 'business_name', 'created_by', 'created_at', 'updated_by', 'updated_at'],
      rows.map((p) => [p.profile_id, p.name, p.business_name, p.created_by, p.created_at ?? null, p.updated_by, p.updated_at]));
  }
  if (/^\s*INSERT INTO\b/i.test(sql) && sql.includes('__inspire_launch')) {
    const row = Object.fromEntries((body.parameters || []).map((p) => [p.name, p.value]));
    state.launches.push(row);
    state.launchers[row.run_id] = row.launched_by;
    state.ledgerSessions.push(row.session_id);
    if (row.opened_session === 'true') state.sessionLaunchers[row.session_id] = row.launched_by;
    return sqlResult(['num_inserted_rows'], [['1']]);
  }
  if (/^\s*SELECT business_name FROM\b/i.test(sql) && sql.includes('__inspire_session')) {
    const sid = (/session_id = (\d+)/.exec(sql) || [])[1];
    return sqlResult(['business_name'], Object.hasOwn(state.sessionBusiness, sid) ? [[state.sessionBusiness[sid]]] : []);
  }
  if (/^\s*SELECT 1 AS seen\b/i.test(sql) && sql.includes('__inspire_session')) {
    return sqlResult(['seen'], state.knownSessions.includes(paramOf(body, 'session_id')) ? [['1']] : []);
  }
  if (/^\s*SELECT 1 AS seen\b/i.test(sql) && sql.includes('__inspire_launch')) {
    const sid = paramOf(body, 'session_id');
    return sqlResult(['seen'], state.ledgerSessions.includes(sid) || state.sessionLaunchers[sid] ? [['1']] : []);
  }
  if (/^\s*SELECT job_id FROM\b/i.test(sql) && sql.includes('__inspire_launch')) {
    const run = paramOf(body, 'run_id');
    const row = state.launches.find((l) => l.run_id === run);
    return sqlResult(['job_id'], row ? [[row.job_id]] : []);
  }
  if (/^\s*SELECT\b/i.test(sql) && sql.includes('__inspire_launch') && sql.includes('run_id = :run_id')) {
    const who = state.launchers[paramOf(body, 'run_id')];
    return sqlResult(['launched_by'], who ? [[who]] : []);
  }
  if (/^\s*SELECT CAST\(session_id AS STRING\) AS session_id, CAST\(run_id AS STRING\) AS run_id FROM\b/.test(sql) && sql.includes('__inspire_launch')) {
    const ids = (body.parameters || []).filter((p) => /^s\d+$/.test(p.name)).map((p) => p.value);
    return sqlResult(['session_id', 'run_id'], state.launches.filter((l) => ids.includes(l.session_id) && !l.currency).map((l) => [l.session_id, l.run_id]));
  }
  if (/^\s*SELECT CAST\(session_id AS STRING\) AS session_id, currency FROM\b/.test(sql) && sql.includes('__inspire_launch')) {
    const ids = (body.parameters || []).filter((p) => /^s\d+$/.test(p.name)).map((p) => p.value);
    return sqlResult(['session_id', 'currency'], state.launches.filter((l) => ids.includes(l.session_id) && l.currency).map((l) => [l.session_id, l.currency]));
  }
  if (/^\s*SELECT\b/i.test(sql) && sql.includes('__inspire_launch') && sql.includes('session_id IN (:s0')) {
    const ids = (body.parameters || []).filter((p) => /^s\d+$/.test(p.name)).map((p) => p.value);
    return sqlResult(['session_id', 'launched_by'], ids.filter((id) => state.sessionLaunchers[id]).map((id) => [id, state.sessionLaunchers[id]]));
  }
  if (/^\s*SELECT\b/i.test(sql) && sql.includes('__inspire_launch') && sql.includes('session_id = :session_id')) {
    const sid = paramOf(body, 'session_id');
    const rows = state.launches.filter((l) => l.session_id === sid && l.run_type === 'discovery' && (!/AND opened_session\b/.test(sql) || l.opened_session === 'true'));
    const who = state.sessionLaunchers[sid] || (rows[0] && rows[0].launched_by);
    return sqlResult(['launched_by'], who ? [[who]] : []);
  }
  if (/^\s*SELECT s\.generation_path\b/i.test(sql) && sql.includes(`\`main\`.\`inspire\`.\`__inspire_launch\``)) {
    const db = paramOf(body, 'inspire_database');
    const sessions = (state.sessionRows || {})[APP_DB] || [];
    const rows = state.launches.filter((l) => /output_checked IN \('passed', 'manager'\)/.test(sql) && ['passed', 'manager'].includes(l.output_checked) && l.inspire_database === db)
      .map((l) => [sessions.find((s) => String(s.session_id) === String(l.session_id)), l.output_folder])
      .filter(([s]) => s).map(([s, folder]) => [s.generation_path, folder, s.business_name ?? null]);
    return sqlResult(['generation_path', 'output_folder', 'business_name'], rows);
  }
  if (/^\s*SELECT CAST\(run_id AS STRING\) AS run_id, session_id, launched_at\b/.test(sql) && sql.includes('__inspire_launch')) {
    const db = paramOf(body, 'inspire_database');
    const rows = state.launches.filter((l) => l.inspire_database === db && l.run_type === 'discovery' && l.opened_session === 'true')
      .map((l) => [String(l.run_id), l.session_id, l.launched_at || '2026-11-02T10:00:00.000Z']).reverse();
    return sqlResult(['run_id', 'session_id', 'launched_at'], rows);
  }
  if (/^\s*SELECT CAST\(session_id AS STRING\) AS session_id FROM\b/.test(sql) && sql.includes('__inspire_session')) {
    const asked = (body.parameters || []).map((p) => p.value);
    return sqlResult(['session_id'], asked.filter((sid) => state.knownSessions.includes(sid)).map((sid) => [sid]));
  }
  if (/^\s*SELECT\b/i.test(sql) && sql.includes('AS business_rank') && sql.includes('__inspire_session')) {
    const columns = ['session_id', 'business_name', 'completed_percent', 'create_at', 'business_runs', 'business_rank', ...['catalogs', 'schemas_str', 'tables_str'].filter((c) => state.sessionList.some((s) => s[c] != null))];
    return sqlResult(columns, state.sessionList.map((s) => columns.map((c) => (s[c] == null ? null : String(s[c])))));
  }
  if (/^SELECT .+ FROM `[^`]+`\.`information_schema`\.`\w+`/.test(sql)) return sqlResult(['x'], []); // the snapshot reads (REQ-593a)
  if (/^\s*DESCRIBE TABLE\b/i.test(sql) && sql.includes('__inspire_usecases') && state.usecaseColumns) {
    return sqlResult(['col_name', 'data_type'], state.usecaseColumns.map((name) => [name, 'string']));
  }
  if (/^\s*DESCRIBE TABLE\b/i.test(sql) && !sql.includes('__inspire_usecases')) {
    const name = sql.replace(/^\s*DESCRIBE TABLE\s+/i, '').replace(/`/g, '');
    const cols = (state.tableColumns || {})[name];
    if (!cols) return { statement_id: 's1', status: { state: 'FAILED', error: { message: `[TABLE_OR_VIEW_NOT_FOUND] The table ${name} cannot be found` } } };
    return sqlResult(['col_name', 'data_type'], cols.map((c) => [c, 'string']));
  }
  // The type read of a picked table: a table the state names columns for is a MANAGED table; any other reads as no row.
  const infoType = /^\s*SELECT table_type FROM `([^`]+)`\.information_schema\.tables\b/i.exec(sql);
  if (infoType) {
    const name = `${infoType[1]}.${paramOf(body, 's')}.${paramOf(body, 't')}`.toLowerCase();
    return sqlResult(['table_type'], (state.tableColumns || {})[name] ? [['MANAGED']] : []);
  }
  // The column read of a picked table answers from the same tableColumns as DESCRIBE, the way information_schema lists what the
  // caller can see: a table the state does not name reads as no rows.
  const infoColumns = /^\s*SELECT column_name, data_type, ordinal_position FROM `([^`]+)`\.information_schema\.columns\b/i.exec(sql);
  if (infoColumns) {
    const name = `${infoColumns[1]}.${paramOf(body, 's')}.${paramOf(body, 't')}`.toLowerCase();
    const cols = (state.tableColumns || {})[name] || [];
    return sqlResult(['column_name', 'data_type', 'ordinal_position'], cols.map((c, i) => [c, 'string', String(i + 1)]));
  }
  // REQ-389: the Results list reads a session's use cases whole, and the Table Scope of each session it lists.
  if (/^\s*SELECT \*( EXCEPT \([^)]*\))? FROM\b/i.test(sql) && sql.includes('__inspire_usecases')) {
    const asked = String((/WHERE session_id = (\d+)/.exec(sql) || [])[1] || '');
    const rows = (state.listedUseCases || []).filter((u) => String(u.session_id) === asked);
    const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    return sqlResult(columns, rows.map((r) => columns.map((c) => (r[c] == null ? null : String(r[c])))));
  }
  if (/^\s*SELECT CAST\(session_id AS STRING\) AS session_id, table_scope FROM\b/.test(sql) && sql.includes('__inspire_session')) {
    const ids = ((/session_id IN \(([^)]*)\)/.exec(sql) || [])[1] || '').split(',').map((t) => t.trim()).filter(Boolean);
    return sqlResult(['session_id', 'table_scope'], ids.filter((id) => (state.sessionTableScopes || {})[id] !== undefined)
      .map((id) => [id, state.sessionTableScopes[id]]));
  }
  if (/^\s*SELECT session_id,/.test(sql) && sql.includes('__inspire_usecases')) {
    const lacking = (state.usecaseColumns ? USECASE_RULE_COLUMNS.filter((c) => !state.usecaseColumns.includes(c) && new RegExp(`\\b${c}\\b`).test(sql)) : []);
    if (lacking.length) return { statement_id: 's1', status: { state: 'FAILED', error: { message: `[UNRESOLVED_COLUMN] A column with name \`${lacking[0]}\` cannot be resolved.` } } };
    const asked = new Set(((/WHERE session_id IN \(([^)]*)\)/.exec(sql) || [])[1] || '').split(',').map((t) => t.trim()).filter(Boolean));
    const rows = state.usecases.filter((u) => asked.has(u.session_id));
    if (sql.includes('AS usecase_count')) {
      const ruleOf = (name) => (new RegExp(`CASE WHEN ((?:(?!CASE WHEN).)+?) THEN 1 ELSE 0 END\\) AS INT\\) AS ${name}\\b`).exec(sql) || [])[1] || null;
      const highRule = ruleOf('high_priority_count');
      const meetsRule = ruleOf('meets_bar_count');
      if (!state.usecaseColumns && (highRule !== HIGH_PRIORITY_SQL || meetsRule !== MEETS_BAR_SQL)) throw new Error(`overview counts are not the shared rule: ${sql}`);
      if (meetsRule && meetsRule !== MEETS_BAR_SQL) throw new Error(`the quality count is not the shared rule: ${sql}`);
      const counted = (name) => !new RegExp(`CAST\\(NULL AS INT\\) AS ${name}\\b`).test(sql);
      const sids = [...new Set(rows.map((u) => u.session_id))];
      const withDocs = sql.includes('AS docs_count');
      return sqlResult(['session_id', 'usecase_count', 'high_priority_count', 'meets_bar_count', 'domain_count', ...(withDocs ? ['docs_count'] : [])], sids.map((sid) => {
        const mine = rows.filter((u) => u.session_id === sid);
        const meets = mine.filter((u) => !BELOW_BAR_ELITE_STATUSES.includes(String(u.elite_status || '').trim().toUpperCase()));
        const high = highRule ? rowsMatching(highRule, mine) : null;
        return [sid, String(mine.length), high ? String(high.length) : null, meetsRule ? String(meets.length) : null,
          counted('domain_count') ? String(new Set(mine.map((u) => u.business_domain)).size) : null, ...(withDocs ? [String(mine.filter((u) => u.docs_generated_at).length)] : [])];
      }));
    }
    if (sql.includes(' AS Name,')) {
      return sqlResult(['session_id', 'Name', 'name_with_technique', 'rn'],
        rows.map((u, i) => [u.session_id, u.use_case, u.name_with_technique == null ? null : String(u.name_with_technique), String(i + 1)]));
    }
    return sqlResult(['session_id', 'title', 'rn'], rows.map((u, i) => [u.session_id, u.use_case, String(i + 1)]));
  }
  if (/^\s*SELECT\b/i.test(sql) && sql.includes('__inspire_implement')) {
    if (state.implementReadError) return { statement_id: 's1', status: { state: 'FAILED', error: { message: state.implementReadError } } };
    const rows = state.history.map((r) => HISTORY_COLUMNS.map((c) => {
      if (c === 'spec_json') return JSON.stringify(r[c] || {});
      if (c === 'built_framing') return r[c] == null ? null : JSON.stringify(r[c]);
      return r[c] == null ? null : String(r[c]);
    }));
    return sqlResult(HISTORY_COLUMNS, rows);
  }
  return sqlResult(['ok'], []);
}

function categoryOf(method, path, body, token) {
  if (path === '/oidc/v1/token') return 'auth';
  if (method === 'GET' && path === `/api/2.0/permissions/apps/${APP_NAME}`) return 'policy';
  if (method === 'GET' && path === '/api/2.0/preview/scim/v2/Me' && token === PERSON_TOKEN) return 'policy';
  if (method === 'POST' && path === '/api/2.0/sql/statements') {
    const sql = String(body.statement || '');
    if (/^\s*SELECT\b/i.test(sql) && /__inspire_launch|__inspire_implement/.test(sql) && body.warehouse_id === APP_WAREHOUSE) return 'policy';
  }
  return 'action';
}

function json(data, status = 200) {
  return { ok: status >= 200 && status < 300, status, headers: new Map([['content-type', 'application/json']]),
    json: async () => data, text: async () => JSON.stringify(data), arrayBuffer: async () => Buffer.from(JSON.stringify(data)), clone: () => json(data, status) };
}

async function stubFetch(url, opts = {}) {
  const u = new URL(String(url));
  const method = String(opts.method || 'GET').toUpperCase();
  const headers = opts.headers || {};
  const auth = String(headers.Authorization || headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  let body = {};
  if (typeof opts.body === 'string') {
    try { body = JSON.parse(opts.body); } catch { body = {}; }
  }
  const call = { method, path: u.pathname, query: u.search, token, statement: body.statement || '', raw: typeof opts.body === 'string' ? opts.body : '', category: categoryOf(method, u.pathname, body, token), at: Date.now() };
  state.calls.push(call);
  if (state.fetchDelayMs && call.category === 'action') await new Promise((r) => setTimeout(r, state.fetchDelayMs)); // a slow workspace: each launch check call takes this long
  // holdFetch(url, method) => true makes the workspace never answer that call (a stalled warehouse or listing).
  // A held call honours the abort signal the way fetch does: it rejects when the caller aborts, and never answers otherwise.
  if (state.holdFetch && state.holdFetch(u, method)) {
    return new Promise((_, reject) => {
      if (opts.signal) opts.signal.addEventListener('abort', () => reject(Object.assign(new Error('This operation was aborted'), { name: 'AbortError' })), { once: true });
    });
  }
  if (state.delayFetch) { const ms = state.delayFetch(u, method, call); if (ms) await new Promise((resolve) => setTimeout(resolve, ms)); }
  if (u.pathname === '/oidc/v1/token') return json({ access_token: APP_TOKEN, expires_in: state.oidcExpiresIn || 3600 });
  // REQ-597: respond(url, method, token) => { status, data } answers one probe a test shapes; null falls through to the defaults.
  const shaped = state.respond && state.respond(u, method, token);
  if (shaped) return shaped.raw === undefined ? json(shaped.data, shaped.status || 200) : { ...json(null, shaped.status || 200), text: async () => shaped.raw };
  // REQ-420: the App's own listing of the catalogs it can read; state.spCatalogs overrides the default.
  if ((token === APP_TOKEN || token === PERSON_TOKEN) && u.pathname === '/api/2.1/unity-catalog/catalogs') {
    return json({ catalogs: (state.spCatalogs || ['main', 'samples', 'inspire_kinds_rc7']).map((name) => ({ name })) });
  }
  if (u.pathname === `/api/2.0/permissions/apps/${APP_NAME}`) {
    if (state.aclStatus !== 200) return json({ message: 'denied' }, state.aclStatus);
    if (token === PERSON_TOKEN && !state.personAppsScope) {
      return json({ error_code: 403, message: 'Provided OAuth token does not have required scopes: access-management' }, 403);
    }
    const me = String(state.person || '').toLowerCase();
    const manages = token === PERSON_TOKEN && (state.managers.map((m) => m.toLowerCase()).includes(me)
      || state.personGroups.some((g) => state.managerGroups.includes(g)));
    if (!manages) return json({ error_code: 'PERMISSION_DENIED', message: 'User 1 does not have apps.ruleSets/get on workspaces/1/apps/1/ruleSets/default' }, 403);
    return json({ access_control_list: [
      ...state.managers.map((user_name) => ({ user_name, all_permissions: [{ permission_level: 'CAN_MANAGE' }] })),
      ...state.managerGroups.map((group_name) => ({ group_name, all_permissions: [{ permission_level: 'CAN_MANAGE' }] })),
      { group_name: 'users', all_permissions: [{ permission_level: 'CAN_USE' }] },
    ] });
  }
  if (u.pathname === '/api/2.0/preview/scim/v2/Me') {
    if (token === PERSON_TOKEN) {
      const type = (display) => ((state.indirectGroups || []).includes(display) ? 'indirect' : 'direct');
      return json({ userName: state.person || '', groups: state.personGroups.map((display) => ({ display, type: type(display) })) });
    }
    return json({ userName: APP_SP, applicationId: APP_SP, displayName: APP_NAME });
  }
  if (state.ucSchemas && u.pathname === '/api/2.1/unity-catalog/schemas') return json({ schemas: (state.ucSchemas[u.searchParams.get('catalog_name')] || []).map((name) => ({ name })) });
  if (state.ucTables && u.pathname === '/api/2.1/unity-catalog/tables') {
    const names = state.ucTables[`${u.searchParams.get('catalog_name')}.${u.searchParams.get('schema_name')}`] || [];
    return json({ tables: names.map((name) => (typeof name === 'string' ? { name } : name)) });
  }
  // c37: gatewayModelIds lists the system.ai models the gateway names; gatewayChat(body) -> { status, data } answers a gateway chat call.
  if (state.gatewayModelIds && u.pathname === '/ai-gateway/anthropic/v1/models') return json({ data: state.gatewayModelIds.map((id) => ({ id })) });
  if (state.gatewayChat && u.pathname === '/ai-gateway/mlflow/v1/chat/completions') { const got = state.gatewayChat(body); return json(got.data, got.status || 200); }
  // REQ-BIG-01: the presigned link of a result read as EXTERNAL_LINKS answers state.externalChunks (a test sets it), with no workspace token on it.
  if (state.externalChunks && u.hostname === 'store.example') return json(state.externalChunks);
  if (u.pathname === '/api/2.0/sql/statements') return json(answerSql(body));
  // REQ-405: the launch check probes a chat model the App can query; state.modelDenied refuses every probe, as a workspace does when the App lacks CAN_QUERY.
  if (state.modelRateLimited && (u.pathname === '/api/2.0/serving-endpoints' || /^\/serving-endpoints\/[^/]+\/invocations$/.test(u.pathname))) return json({ error_code: 'REQUEST_LIMIT_EXCEEDED', message: 'rate limit exceeded' }, 429);
  if (u.pathname === '/api/2.0/serving-endpoints') return json({ endpoints: [{ name: 'databricks-claude-sonnet-4-6', id: 'ep-claude-46', task: 'llm/v1/chat', state: { ready: 'READY' } }] });
  // c33: modelReply(body, endpoint) gives the chat model's answer text for a test (null falls through to the plain 'OK').
  const modelText = state.modelReply && /^\/serving-endpoints\/[^/]+\/invocations$/.test(u.pathname) ? state.modelReply(body, u.pathname.split('/')[2]) : null;
  if (modelText != null) return json({ choices: [{ message: { content: modelText } }] });
  if (/^\/serving-endpoints\/[^/]+\/invocations$/.test(u.pathname)) (state.modelProbeTokens ||= []).push(token); // REQ-405: which identity each model probe ran as
  if (/^\/serving-endpoints\/[^/]+\/invocations$/.test(u.pathname)) return state.modelDenied ? json({ error_code: 'PERMISSION_DENIED', message: 'the App cannot query this endpoint' }, 403) : json({ choices: [{ message: { content: 'OK' } }] });
  // REQ-593a: the launch's metadata snapshot (read as the person) is saved in the run folder; the stub reads nothing and takes the file.
  if (u.pathname === '/api/2.0/workspace/import') return state.importOk || /\.inspire_snapshots\//.test(String(body && body.path)) ? json({}) : json({ message: 'stubbed import refused' }, 400);
  if (u.pathname === '/api/2.0/workspace/export' && state.exportDenied) return json({ error_code: 'PERMISSION_DENIED', message: 'raw workspace detail' }, 403);
  const file = u.pathname.startsWith('/api/2.0/fs/files/') ? decodeURIComponent(u.pathname.slice('/api/2.0/fs/files'.length)) : '';
  if (file && Object.hasOwn(state.files, file)) {
    if (state.files[file] == null) return json({ error_code: 'NOT_FOUND', message: 'not found' }, 404);
    // SEC-02: a person reads a volume file with their own token (the fake grants READ VOLUME to the App and to the signed-in person).
    if (token !== APP_TOKEN && token !== PERSON_TOKEN) return json({ error_code: 'PERMISSION_DENIED', message: 'no READ VOLUME' }, 403);
    const whole = Buffer.from(state.files[file]);
    const range = /^bytes=(\d+)-$/.exec(String(headers.Range || headers.range || ''));
    const part = range ? whole.subarray(Number(range[1])) : whole;
    return { ok: true, status: range ? 206 : 200, headers: new Map([['content-length', String(method === 'HEAD' ? whole.length : part.length)]]),
      json: async () => JSON.parse(part.toString()), text: async () => (method === 'HEAD' ? '' : part.toString()), arrayBuffer: async () => part };
  }
  const statusFailure = state.statusErrors && state.statusErrors[u.searchParams.get('path')];
  if (u.pathname === '/api/2.0/workspace/get-status' && statusFailure === 'network') throw new Error('getaddrinfo ENOTFOUND workspace.internal.example');
  if (u.pathname === '/api/2.0/workspace/get-status' && statusFailure) return json({ error_code: 'INTERNAL_ERROR', message: 'raw workspace detail' }, statusFailure);
  // c33 B2: notebookObjects lists workspace paths that answer as a NOTEBOOK object (a custom notebook a manager picked).
  if (u.pathname === '/api/2.0/workspace/get-status' && (state.notebookObjects || []).includes(u.searchParams.get('path'))) return json({ object_type: 'NOTEBOOK', path: u.searchParams.get('path') });
  if (u.pathname === '/api/2.0/workspace/get-status' && (state.presentPaths || []).includes(u.searchParams.get('path'))) return json({ object_type: 'FILE', path: u.searchParams.get('path') });
  const folder = folderAnswer(state, { method, pathname: u.pathname, searchParams: u.searchParams, body, token }, writableBy);
  if (folder) return json(folder[1], folder[0]);
  if (token === PERSON_TOKEN && /^\/api\/2\.1\/unity-catalog\/(effective-permissions|permissions|volumes)\//.test(u.pathname)) {
    return json({ error_code: 403, message: 'Provided OAuth token does not have required scopes: unity-catalog' }, 403);
  }
  if (u.pathname === '/api/2.1/jobs/create') {
    if (state.jobCreateDelayMs) await new Promise((r) => setTimeout(r, state.jobCreateDelayMs)); // a slow workspace: the job create answers late
    state.createdJob = body;
    if (state.createFailure) return json({ error_code: 'INVALID_PARAMETER_VALUE', message: state.createFailure }, 400);
    if (state.createdJobIdText) return { ...json({}), text: async () => `{"job_id": ${state.createdJobIdText}}` };
    // Each create has its own id (5, 6, ...) so launches in flight together keep their own job (RC6-DIS-02).
    const jobId = 5 + Object.keys(state.jobsById).length;
    state.jobsById[jobId] = body;
    return json({ job_id: jobId });
  }
  if (u.pathname === '/api/2.1/jobs/run-now') {
    state.runJobs[String(state.nextRunId)] = state.jobsById[body && body.job_id] || state.createdJob;
    const runId = state.nextRunId;
    state.nextRunId += 1;
    return json({ run_id: runId });
  }
  if (u.pathname === '/api/2.1/jobs/runs/get' && state.runStates) {
    const id = u.searchParams.get('run_id');
    // runViewDenied = { tokens, jobId, status } answers the listed tokens with Databricks' refusal for a job they cannot view.
    if (state.runViewDenied && state.runViewDenied.tokens.includes(token)) {
      const denied = state.runViewDenied;
      if (denied.status === 404) return json({ error_code: 'RESOURCE_DOES_NOT_EXIST', message: `Run ${id} does not exist.` }, 404);
      return json({ error_code: 'PERMISSION_DENIED', message: `User 00000000-0000-0000-0000-000000000000 does not have View or Admin or Manage Run or Owner permissions on job ${denied.jobId}.` }, 403);
    }
    if (!state.runStates[id]) return json({ error_code: 'RESOURCE_DOES_NOT_EXIST', message: `Run ${id} does not exist.` }, 404);
    const job = state.runJobs[id] || {};
    const run = typeof state.runStates[id] === 'object' ? state.runStates[id] : { life_cycle_state: state.runStates[id] };
    return json({ run_id: Number(id), state: { life_cycle_state: run.life_cycle_state, result_state: run.result_state }, execution_duration: run.execution_duration,
      tasks: (run.tasks || job.tasks || []).map((t) => ({ task_key: t.task_key, cluster_instance: t.cluster_instance, notebook_task: t.notebook_task, resolved_values: t.resolved_values, run_id: t.run_id, state: t.state })) });
  }
  if (u.pathname === '/api/2.1/jobs/runs/get-output' && state.runOutputs) {
    const rid = u.searchParams.get('run_id');
    const parent = state.runStates && state.runStates[rid];
    if (parent && typeof parent === 'object' && (parent.tasks || []).length > (state.parentRefusesSingle ? 0 : 1)) return json({ error_code: 'INVALID_PARAMETER_VALUE', message: 'Retrieving the output of runs with multiple tasks is not supported. Please retrieve the output of each individual task run instead.' }, 400);
    const out = state.runOutputs[rid];
    return out ? json(out) : json({ error_code: 'RESOURCE_DOES_NOT_EXIST', message: 'no output' }, 404);
  }
  return json({});
}

function writableBy(parent, token) {
  const [, top, catalog, schema, volume] = parent.split('/');
  const grant = top === 'Volumes' ? (state.volumes[`${catalog}.${schema}.${volume}`] || {}).writers : (state.folders[parent] || {}).writers;
  if (grant === '*') return true;
  if (token === APP_TOKEN) return Array.isArray(grant) && grant.includes(APP_SP);
  if (token !== PERSON_TOKEN || !Array.isArray(grant)) return false;
  const reached = new Set([String(state.person || '').toLowerCase()]);
  let level = state.personGroups.map((g) => `group:${g}`);
  while (level.length) {
    level.forEach((g) => reached.add(g));
    level = level.flatMap((g) => (state.groupParents[g.slice('group:'.length)] || []).map((p) => `group:${p}`)).filter((g) => !reached.has(g));
  }
  return grant.some((who) => reached.has(String(who).toLowerCase()));
}

let started = null;

function startServer() {
  if (started) return started;
  Object.assign(process.env, ENV);
  // SEC-15 (c23): a test file that sets SERVER_APP_LOCAL_DEV runs the server as local development, where the sp-token helper exists.
  if (process.env.SERVER_APP_LOCAL_DEV === '1') { process.env.NODE_ENV = 'development'; delete process.env.DATABRICKS_APP_NAME; }
  global.fetch = stubFetch;
  for (const level of ['log', 'info', 'warn', 'error']) console[level] = (...args) => { state.logs.push(args.map(String).join(' ')); };
  const { app } = require('../../server');
  started = new Promise((resolve) => { const s = http.createServer(app).listen(0, HOST, () => resolve({ server: s, port: s.address().port })); });
  return started;
}

async function request(method, path, { person = 'nonowner@example.com', body, headers = {}, signedIn = true, userToken = true } = {}) {
  const { port } = await startServer();
  state.person = person;
  const sent = { 'content-type': 'application/json', ...headers };
  if (signedIn && person) {
    sent['x-forwarded-email'] = person;
    sent['x-forwarded-preferred-username'] = person;
    if (userToken) sent['x-forwarded-access-token'] = PERSON_TOKEN;
  }
  const payload = body === undefined ? undefined : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const req = http.request({ host: HOST, port, method, path, headers: payload ? { ...sent, 'content-length': Buffer.byteLength(payload) } : sent }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { text += chunk; });
      res.on('end', () => {
        let data = null;
        try { data = JSON.parse(text); } catch { data = null; }
        resolve({ status: res.statusCode, data, text, headers: res.headers });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function stopServer() {
  if (started) { const { server } = await started; await new Promise((resolve) => server.close(resolve)); }
  started = null;
}

module.exports = { sqlResult, APP_NAME, APP_SP, APP_TOKEN, APP_DB, APP_WAREHOUSE, PERSON_TOKEN, state, reset, request, startServer, stopServer };
