// REQ-587 (d6) run plans: the plan store (<inspire_db>.__inspire_run_plans, one row per run) and the launcher queue.
//   POST /api/inspire/runplans/launch  { inspire_database, warehouse_id, params, notebook_path, cluster_id, profile_id, runs: [{ selected, plan }] }
//        every plan is checked against app/shared/run_plan.schema.json first (400, nothing stored); a run with selected: false is stored deferred, every other run queued.
//   GET  /api/inspire/runplans?inspire_database&warehouse_id[&session_id]   the person's runs with state and progress
//   POST /api/inspire/runplans/start   { planId }   deferred or failed -> queued, and it runs when the session has a free slot
//   POST /api/inspire/runplans/defer   { planId }  a queued run is set to not run (deferred); start puts it back at its rank
//   POST /api/inspire/runplans/cancel  { planId }
//   POST /api/inspire/runplans/move    { planId, direction: up|later }  a queued run swaps places with its neighbour; the order is saved
//   POST /api/inspire/runplans/tick    advance the queue now (the App also ticks on a timer, so it moves with no browser open)
// A run is launched through deps.launchRun (the launch form's own checks and job). The job gets 14_session_id and one "- RUN PLAN: <plan_id>" line
// in 08_generation_instructions; the plan itself stays in the store and is never sent inline. At most MAX_RUNNING runs run per session.
const schema = require('../../shared/run_plan.schema.json');
const { isMissingTableError } = require('./inspireFeedback');
const LB = require('./launchBoard');
const { INSPIRE_NOTEBOOK_WIDGET_KEYS, narrowTableScopeToPicks } = require('./inspireJobParams');
const { isMissingColumnError } = require('./inspireImplement');
const { parseExactJson } = require('./exactJson');
const { grantsAreHeld, runHeld } = require('./requestPerson');
const { plural } = require('./plural');
const { runProgressOf } = require('../../shared/stageProgress.mjs');

const MAX_RUNNING = 2;
const TABLE = '__inspire_run_plans';
const STEP_TABLE = '__inspire_step';
const LEDGER = '__inspire_step_ledger';
const LINE = '- RUN PLAN: ';
const planIdOf = (params) => { const hit = String((params && params['08_generation_instructions']) || '').split('\n').find((l) => l.startsWith(LINE)); return hit ? hit.slice(LINE.length).trim() : ''; };
const IMPLEMENT_TABLE = '__inspire_implement';
const FINISHED = ['done', 'failed', 'cancelled'];
const LABELS = { running: 'Running', queued: 'Enqueued', done: 'Completed', archived: 'Archived', failed: 'Failed', cancelled: 'Cancelled', deferred: 'Deferred', planned: 'Planned' };
// RUN-3 baseline for "discovery cost saved": the manual effort of documenting one table by hand, 2 hours at 100 USD an hour. One place to change it.
const RUN_COST_BASELINE = { hours_per_table: 2, hourly_rate: 100 };
// RUN-3b: what a run actually cost. LLM list prices in USD per 1M tokens by served-model name substring, the same models and input prices as STEP_LEDGER_INPUT_USD_PER_MTOK in
// inspire_lib.py (Anthropic list prices, https://www.anthropic.com/pricing); cache reads bill at 0.1x and cache writes at 1.25x the input price. A model not listed is unpriced (usd null).
const LLM_USD_PER_MTOK = [['claude-opus', { input: 5, output: 25 }], ['claude-sonnet', { input: 3, output: 15 }], ['claude-haiku', { input: 1, output: 5 }]];
const CACHE_READ_X = 0.1;
const CACHE_WRITE_X = 1.25;
// Serverless Jobs compute list price per DBU and an ASSUMED consumption per hour of run time: the Jobs API does not report DBUs,
// so this is an estimate (the App does not read the billing tables). Another compute type (a classic cluster bills by node type and count) is not priced.
const DBU_RATES = { serverless: { usd_per_dbu: 0.35, dbu_per_hour: 4 } };
const ENDED_STATE = { SUCCESS: 'done', CANCELED: 'cancelled', CANCELLED: 'cancelled' };
const ENDED = new Set(['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED']);
// REQ-806: a killed run never writes its own end, so the Databricks run state is the truth: the settled status and, for a failure, the platform's words.
const endedOf = (state) => {
  if (!state || !ENDED.has(state.life_cycle_state)) return null;
  const status = ENDED_STATE[state.result_state] || 'failed';
  return { status, reason: status === 'failed' ? String(state.state_message || '').trim() || `The run ended: ${state.result_state || state.life_cycle_state}` : '' };
};
// A launch answered with one of these is a busy platform, not a bad request: the run stays queued and the next tick launches it again.
const TRANSIENT_LAUNCH = new Set([429, 502, 503, 504]);
const MISSING_TTL_MS = 60 * 1000;
// A running row has its job_run_id from the same write; one still without it after this long never got a run, so it is failed instead of shown running forever.
const START_WINDOW_MS = 10 * 60 * 1000;
// plan.advanced carries W8 values with the same keys as the notebook widgets. The run owns its session, database, operation and implement keys.
const RUN_OWNED_KEYS = new Set(['14_session_id', '02_inspire_database', '15_operation', 'inspire_implement_use_case', 'inspire_implement_spec_version']);
const ADVANCED_KEYS = new Set(INSPIRE_NOTEBOOK_WIDGET_KEYS.filter((k) => !RUN_OWNED_KEYS.has(k)));
const advancedOf = (advanced) => Object.fromEntries(Object.entries(advanced && typeof advanced === 'object' ? advanced : {}).filter(([k]) => ADVANCED_KEYS.has(k)));
const text = (v) => (v == null ? '' : String(v).trim());
const fail = (status, message) => Object.assign(new Error(message), { statusCode: status });
const lower = (v) => text(v).toLowerCase();

// ---- schema check: the keywords run_plan.schema.json uses (type, const, enum, required, properties, additionalProperties, items, minItems, uniqueItems,
// minLength, minimum, pattern, $ref, format date-time). Answers a list of problems; empty means valid.
function check(node, value, at, problems) {
  if (node.$ref) node = node.$ref.split('/').slice(1).reduce((n, k) => n[k], schema);
  if ('const' in node && value !== node.const) return problems.push(`${at} must be ${JSON.stringify(node.const)}`);
  if (node.enum && !node.enum.includes(value)) return problems.push(`${at} must be one of ${node.enum.join(', ')}`);
  const kind = Array.isArray(value) ? 'array' : (value === null ? 'null' : typeof value);
  if (node.type === 'integer' ? !Number.isInteger(value) : (node.type && node.type !== kind)) return problems.push(`${at} must be ${node.type}`);
  if (kind === 'string') {
    if (node.minLength && value.length < node.minLength) problems.push(`${at} must not be empty`);
    if (node.pattern && !new RegExp(node.pattern).test(value)) problems.push(`${at} has the wrong shape`);
    if (node.format === 'date-time' && Number.isNaN(Date.parse(value))) problems.push(`${at} must be a date-time`);
  }
  if (kind === 'number' && node.minimum != null && value < node.minimum) problems.push(`${at} must be at least ${node.minimum}`);
  if (kind === 'array') {
    if (node.minItems && value.length < node.minItems) problems.push(`${at} needs at least ${plural(node.minItems, 'item')}`);
    if (node.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) problems.push(`${at} must not repeat an item`);
    if (node.items) value.forEach((v, i) => check(node.items, v, `${at}[${i}]`, problems));
  }
  if (kind === 'object') {
    for (const key of node.required || []) if (!(key in value)) problems.push(`${at}.${key} is required`);
    for (const [key, v] of Object.entries(value)) {
      if (node.properties && node.properties[key]) check(node.properties[key], v, `${at}.${key}`, problems);
      else if (node.additionalProperties === false) problems.push(`${at}.${key} is not allowed`);
    }
  }
  return problems;
}
const validatePlan = (plan) => { const problems = []; check(schema, plan, 'plan', problems); return plan && plan.run_type === 'Match' ? problems.filter((p) => !/^plan\.(domain has the wrong shape|core_tables needs at least)/.test(p)) : problems; }; // a Match run has no tables and a typed business name // check() may return push()'s count, so read the list

// ---- the store ----------------------------------------------------------------------------------------------------------------------

function tableOf(inspireDatabase, table = TABLE) {
  const parts = text(inspireDatabase).split('.');
  if (parts.length !== 2 || parts.some((p) => !p || /[`\u0000-\u001f\u007f]/.test(p))) throw fail(400, 'inspire_database must be catalog.schema.');
  return `\`${parts[0]}\`.\`${parts[1]}\`.\`${table}\``;
}
const isMissingTable = isMissingTableError;
const str = (name, value) => ({ name, value: value == null ? null : String(value), type: 'STRING' });
const UNKNOWN_CACHE = { hit_pct: null, saved_usd: null };
const finite = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// REQ-592: the prompt-cache figures of a session, from the step ledger the agent writes (cache_read_tokens, cache_write_tokens, cache_saved_usd, and tokens_in =
// uncached input). Rows whose counts are estimates, or whose cache columns are NULL, are left out of the sums: no such row means unknown.
function ledgerStatement(inspireDatabase, sessions) {
  const table = tableOf(inspireDatabase, LEDGER);
  const real = '(tokens_estimated IS NOT TRUE AND cache_read_tokens IS NOT NULL)';
  const names = sessions.map((_, i) => `:s${i}`).join(', ');
  return {
    table,
    sql: `SELECT CAST(session_id AS STRING) AS session_id, COUNT(*) AS n_rows, SUM(CASE WHEN ${real} THEN cache_read_tokens END) AS cache_read, SUM(CASE WHEN ${real} THEN cache_write_tokens END) AS cache_write, `
      + `SUM(CASE WHEN ${real} THEN COALESCE(tokens_in, 0) + cache_read_tokens + COALESCE(cache_write_tokens, 0) END) AS input_total, `
      + `SUM(CASE WHEN ${real} THEN cache_saved_usd END) AS saved_usd FROM ${table} WHERE CAST(session_id AS STRING) IN (${names}) GROUP BY session_id`,
    parameters: sessions.map((s, i) => str(`s${i}`, s)),
  };
}

function createRunPlans(deps) {
  let chain = Promise.resolve();
  const serial = (work) => { const run = chain.then(work, work); chain = run.catch(() => {}); return run; };
  const now = () => (deps.now ? deps.now() : new Date());
  // Every (inspire_database, warehouse_id) a request or launch has named: the timer ticks all of them, not only the App's defaults.
  const known = new Map();
  const remember = (ctx) => { if (ctx && ctx.inspireDatabase && ctx.warehouseId) known.set(`${ctx.inspireDatabase}\u0000${ctx.warehouseId}`, { inspireDatabase: ctx.inspireDatabase, warehouseId: ctx.warehouseId }); };
  const missingCache = new Map();
  // One memo per ledger table whose cache columns (or the table) are not there yet: { table: ms when it was seen }. It expires, because the first run
  // after a fresh install creates the ledger and its cache columns.
  const LEDGER_MEMO_MS = 5 * 60 * 1000;
  const ledgerMissing = new Map();

  const sql = async (ctx, owner, statement, parameters, options) => {
    const req = ctx.reqFor(owner || null);
    return deps.executeSql(req.dbHost, req.dbToken, ctx.warehouseId, statement, parameters, options);
  };
  async function ensure(ctx) {
    const table = tableOf(ctx.inspireDatabase);
    await sql(ctx, null, `CREATE TABLE IF NOT EXISTS ${table} (plan_id STRING, session_id STRING, plan_json STRING, status STRING, job_run_id BIGINT, updated_at TIMESTAMP, owner STRING, launch_json STRING)`);
    await deps.ensureTableColumns(ctx.reqFor(null).dbHost, ctx.reqFor(null).dbToken, ctx.warehouseId, table, [['owner', 'STRING'], ['launch_json', 'STRING']]);
    return table;
  }
  async function rows(ctx) {
    try {
      const got = deps.sqlResultToObjects(await sql(ctx, null, `SELECT plan_id, session_id, plan_json, status, job_run_id, updated_at, owner, launch_json FROM ${tableOf(ctx.inspireDatabase)}`, null, { quietMissing: true }));
      return got.map((r) => {
        let plan = {};
        try { plan = parseExactJson(r.plan_json); } catch (_) { /* a row whose plan cannot be read keeps its status and is sorted last */ }
        return { ...r, plan, order: Number.isInteger(plan.order) ? plan.order : Infinity };
      });
    } catch (err) {
      if (isMissingTable(err)) return [];
      throw err;
    }
  }
  const byPlan = (a, b) => (a.session_id < b.session_id ? -1 : a.session_id > b.session_id ? 1 : (a.order - b.order) || (a.plan_id < b.plan_id ? -1 : 1));
  const savedOf = (row) => { try { return parseExactJson(row.launch_json || '{}') || {}; } catch (_) { return {}; } };
  // A refused launch keeps its plain reason beside the saved launch settings (launch_json.reason), so the Runs list can say why the run failed.
  async function setStatus(ctx, row, status, jobRunId, reason, keep) {
    const parameters = [str('plan_id', row.plan_id), str('session_id', row.session_id), str('status', status)];
    if (jobRunId != null) parameters.push(str('job_run_id', jobRunId));
    if (reason || keep) { row.launch_json = JSON.stringify({ ...savedOf(row), ...(reason ? { reason } : {}), ...keep }); parameters.push(str('launch_json', row.launch_json)); }
    await sql(ctx, null, `UPDATE ${tableOf(ctx.inspireDatabase)} SET status = :status, updated_at = current_timestamp()${jobRunId != null ? ', job_run_id = CAST(:job_run_id AS BIGINT)' : ''}${reason || keep ? ', launch_json = :launch_json' : ''} WHERE plan_id = :plan_id AND session_id = :session_id`, parameters);
    row.status = status;
    if (jobRunId != null) row.job_run_id = String(jobRunId);
  }

  // The launch body of one stored run: the settings saved with the launch, this run's tables and Advanced values, and the RUN PLAN line.
  function bodyOf(row) {
    const saved = savedOf(row);
    const plan = row.plan;
    const params = { ...(saved.params || {}), ...advancedOf(plan.advanced), '14_session_id': text(row.session_id) };
    const own = text(params['08_generation_instructions']).split('\n').filter((l) => !l.startsWith(LINE)).join('\n').trim();
    params['08_generation_instructions'] = `${own ? `${own}\n` : ''}${LINE}${row.plan_id}`;
    const tables = [...(plan.core_tables || []), ...(plan.context_tables || [])];
    if (tables.length) params['01_uc_metadata'] = tables.join(',');
    if (params['17_table_scope']) narrowTableScopeToPicks(params); // REQ-171: this run's tables only
    if (plan.domain && !text(params['00_business_name'])) params['00_business_name'] = plan.domain;
    return { params, notebook_path: saved.notebook_path, cluster_id: saved.cluster_id, profile_id: saved.profile_id };
  }

  // REQ-578: every App of a workspace reads the one plan table and launches its queued rows, so reading 'queued' and launching was not atomic: two Apps (or an App and a
  // page poll on another instance) made two job runs of one plan. The claim is one conditional write (queued -> running, no job run id yet); only the App whose write
  // changed the row launches. A claimed row that never gets a job run id fails after START_WINDOW_MS (advance), so a crash after the claim does not strand it.
  async function claim(ctx, row) {
    const got = await sql(ctx, null, `UPDATE ${tableOf(ctx.inspireDatabase)} SET status = 'running', updated_at = current_timestamp() WHERE plan_id = :plan_id AND session_id = :session_id AND status = 'queued'`,
      [str('plan_id', row.plan_id), str('session_id', row.session_id)]);
    const changed = deps.sqlResultToObjects(got)[0];
    const count = changed && finite(changed.num_affected_rows);
    if (count === 0) { row.status = 'running'; return false; }
    return true;
  }

  async function launchOne(ctx, row) {
    if (!(await claim(ctx, row))) return 'taken';
    let got;
    try {
      const run = () => deps.launchRun(ctx.reqFor(lower(row.owner) || null), bodyOf(row));
      got = await (savedOf(row).no_person_grants ? runHeld(run) : run());
    } catch (err) {
      got = { status: err.statusCode || 503, body: { error: err.message } };
    }
    if (got && got.status < 400 && got.body && got.body.run_id != null) return setStatus(ctx, row, 'running', got.body.run_id);
    const why = text(got && got.body && got.body.error).slice(0, 4000) || `HTTP ${got && got.status}`;
    if (got && TRANSIENT_LAUNCH.has(got.status)) {
      console.warn(`run plan ${row.plan_id}: the launch is busy (${why}), it stays queued`);
      await setStatus(ctx, row, 'queued').catch(() => {});
      return 'busy';
    }
    console.warn(`run plan ${row.plan_id}: the launch failed (${why})`);
    return setStatus(ctx, row, 'failed', null, why);
  }

  // RUN-3b: the actual cost of an ended run, written to launch_json.cost: LLM from the step ledger rows of the job run, DBUs from the run's execution time. A part that cannot be
  // priced is null with its reason in source, never a guess.
  async function costOf(ctx, row, run) {
    const cost = { llm_usd: null, dbu_usd: null, llm_tokens: null, dbu: null, source: { llm: null, dbu: null } };
    try {
      const table = tableOf(ctx.inspireDatabase, LEDGER);
      const got = deps.sqlResultToObjects(await sql(ctx, null, `SELECT models, tokens_in, tokens_out, cache_read_tokens, cache_write_tokens FROM ${table} WHERE job_run_id = :job_run_id AND tokens_estimated IS NOT TRUE`, [str('job_run_id', row.job_run_id)], { quietMissing: true }));
      const sum = (k) => got.reduce((a, r) => a + (finite(r[k]) || 0), 0);
      cost.llm_tokens = { input: sum('tokens_in'), output: sum('tokens_out'), cache_read: sum('cache_read_tokens'), cache_write: sum('cache_write_tokens') };
      const prices = got.map((r) => { const names = text(r.models).split(',').map(lower).filter(Boolean); const hit = names.length === 1 && LLM_USD_PER_MTOK.find(([k]) => names[0].includes(k)); return hit ? hit[1] : null; });
      if (!got.length) cost.source.llm = 'no step ledger rows for this run';
      else if (prices.includes(null)) cost.source.llm = 'a step used no model or more than one model, or one with no list price: tokens recorded, usd not priced';
      else {
        cost.llm_usd = got.reduce((a, r, i) => a + ((finite(r.tokens_in) || 0) * prices[i].input + (finite(r.tokens_out) || 0) * prices[i].output + (finite(r.cache_read_tokens) || 0) * prices[i].input * CACHE_READ_X + (finite(r.cache_write_tokens) || 0) * prices[i].input * CACHE_WRITE_X) / 1e6, 0);
        cost.source.llm = 'step ledger tokens x LLM_USD_PER_MTOK';
      }
    } catch (err) { cost.source.llm = `step ledger not readable: ${text(err && err.message).slice(0, 120)}`; }
    const tasks = (run && run.tasks) || [];
    const ms = finite(run && run.execution_duration);
    if (tasks.some((t) => t && t.cluster_instance && t.cluster_instance.cluster_id)) cost.source.dbu = 'classic cluster: DBUs depend on node type and count, not priced';
    else if (ms == null) cost.source.dbu = 'the Jobs API reported no execution_duration';
    else {
      const rate = DBU_RATES.serverless;
      cost.dbu = (ms / 3600000) * rate.dbu_per_hour;
      cost.dbu_usd = cost.dbu * rate.usd_per_dbu;
      cost.source.dbu = 'estimate: Jobs API execution_duration x DBU_RATES.serverless';
    }
    return cost;
  }
  async function settle(ctx, row, got) {
    const ended = endedOf(got && got.ok && got.data && got.data.state);
    if (!ended) return null;
    const cost = await costOf(ctx, row, got.data).catch(() => null);
    await setStatus(ctx, row, ended.status, null, ended.reason, cost ? { cost } : null).catch(() => { row.status = ended.status; if (ended.reason) row.launch_json = JSON.stringify({ ...savedOf(row), reason: ended.reason }); });
    return ended;
  }

  // One pass: settle the running runs from Databricks, then fill the free slots of each session in plan order.
  async function advance(ctx, onlySession) {
    const all = (await rows(ctx)).filter((r) => !onlySession || r.session_id === onlySession).sort(byPlan);
    for (const row of all.filter((r) => r.status === 'running' && r.job_run_id != null)) {
      const got = await deps.readRun(ctx.reqFor(lower(row.owner) || null), row.job_run_id).catch(() => null);
      await settle(ctx, row, got);
    }
    for (const row of all.filter((r) => r.status === 'running' && r.job_run_id == null && now() - Date.parse(r.updated_at) > START_WINDOW_MS)) await setStatus(ctx, row, 'failed', null, 'The run never started: it has no job run id.').catch(() => {});
    const sessions = [...new Set(all.map((r) => r.session_id))];
    for (const session of sessions) {
      const mine = all.filter((r) => r.session_id === session);
      // The free slots launch together: each launch labels its tables first, so one after the other made the run ids wait for the sum (RC6-DIS-02).
      // A failed launch frees its slot, so the next round fills it; a busy platform (the row stays queued) ends the session's pass.
      for (let batch = mine.filter((r) => r.status === 'queued'); batch.length;) {
        const free = MAX_RUNNING - mine.filter((r) => r.status === 'running').length;
        if (free <= 0) break;
        const got = await Promise.all(batch.slice(0, free).map((row) => launchOne(ctx, row)));
        if (got.includes('busy')) break;
        batch = mine.filter((r) => r.status === 'queued');
      }
    }
    for (const session of sessions) await finalize(ctx, all.filter((r) => r.session_id === session));
    return all;
  }
  // RC7W-W2-07: no run is waiting or running any more, so the session is over: failed when any run failed, else done (the notebook never says so for a run it did not finish).
  const finalized = new Set();
  async function finalize(ctx, mine) {
    const id = mine[0].session_id;
    if (finalized.has(id) || mine.some((r) => ['queued', 'running', 'deferred'].includes(r.status))) return;
    const status = mine.some((r) => r.status === 'failed') ? 'failed' : 'done';
    await sql(ctx, null, `UPDATE ${tableOf(ctx.inspireDatabase, '__inspire_session')} SET processing_status = :status, completed_percent = 100.0, completed_on = COALESCE(completed_on, current_timestamp()) WHERE session_id = CAST(:session_id AS BIGINT) AND (LOWER(processing_status) NOT IN ('done', 'failed', 'ready') OR COALESCE(completed_percent, 0) < 100)`, [str('status', status), str('session_id', id)])
      .then(() => finalized.add(id), (err) => console.warn(`run plan ${id}: the session status was not set (${String(err && err.message).slice(0, 200)})`));
  }
  const tick = (ctx) => serial(async () => { remember(ctx); await advance(ctx); });
  // The timer's pass: the App's defaults plus every database and warehouse a launch or request named. One failing database never stops the others.
  const tickAll = async ({ reqFor, defaults = [] }) => {
    for (const d of defaults) remember(d);
    for (const target of [...known.values()]) await tick({ ...target, reqFor }).catch((err) => console.warn(`run plan tick: ${String(err && err.message).slice(0, 200)}`));
  };

  async function mine(ctx, planId, owner) {
    const row = (await rows(ctx)).find((r) => r.plan_id === planId && (!ctx.sessionId || String(r.session_id) === ctx.sessionId));
    if (!row || lower(row.owner) !== lower(owner)) throw fail(404, 'go/inspire has no such run for you.');
    return row;
  }

  const start = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (!['deferred', 'failed'].includes(row.status)) throw fail(409, `This run is ${row.status}, so it cannot be started.`);
    await setStatus(ctx, row, 'queued');
    const after = (await advance(ctx, row.session_id)).find((r) => r.plan_id === row.plan_id);
    return { plan_id: row.plan_id, status: after.status };
  });

  const defer = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (row.status !== 'queued') throw fail(409, `This run is ${row.status}, so it cannot be set to not run.`);
    await setStatus(ctx, row, 'deferred');
    return { plan_id: row.plan_id, status: 'deferred' };
  });

  // REQ-804: move a queued run one place up (sooner) or later among the queued runs of its session. The order is saved in plan_json.order, so the next
  // pick is the new first; a running run is never touched (its status and job are not written).
  const move = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (row.status !== 'queued') throw fail(409, `This run is ${row.status}, so it cannot be moved.`);
    if (!['up', 'later'].includes(ctx.direction)) throw fail(400, 'direction must be up or later.');
    const line = (await rows(ctx)).filter((r) => r.session_id === row.session_id && r.status === 'queued').sort(byPlan);
    const at = line.findIndex((r) => r.plan_id === row.plan_id);
    const to = at + (ctx.direction === 'up' ? -1 : 1);
    if (to >= 0 && to < line.length) [line[at], line[to]] = [line[to], line[at]];
    for (const [i, r] of line.entries()) {
      if (r.order === i) continue;
      const plan_json = JSON.stringify({ ...r.plan, order: i });
      await sql(ctx, null, `UPDATE ${tableOf(ctx.inspireDatabase)} SET plan_json = :plan_json, updated_at = current_timestamp() WHERE plan_id = :plan_id AND session_id = :session_id`, [str('plan_id', r.plan_id), str('session_id', r.session_id), str('plan_json', plan_json)]);
    }
    return { plan_id: row.plan_id, status: 'queued', order: line.findIndex((r) => r.plan_id === row.plan_id) };
  });

  const cancel = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (!['deferred', 'queued', 'running'].includes(row.status)) throw fail(409, `This run is ${row.status}, so it cannot be cancelled.`);
    if (row.status === 'running' && row.job_run_id != null) {
      const stopped = await deps.cancelRun(ctx.reqFor(lower(row.owner) || null), row.job_run_id);
      if (stopped && stopped.ok === false) throw fail(502, 'Databricks did not cancel the run.');
    }
    await setStatus(ctx, row, 'cancelled');
    return { plan_id: row.plan_id, status: 'cancelled' };
  });

  // RUN-2: archive hides a finished run (the status it had is kept in launch_json.archived_from, so restore returns it); delete removes the run's
  // own state row and use-case rows and nothing else: the Apps, dashboards and Genie spaces it built stay. Same owner rule as cancel.
  const archive = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (row.status === 'archived') throw fail(409, 'This run is already archived.');
    if (!FINISHED.includes(row.status)) throw fail(409, 'Only a finished run can be archived. Cancel it first.');
    await setStatus(ctx, row, 'archived', null, null, { archived_from: row.status });
    return { ok: true, status: 'archived' };
  });
  const restore = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (row.status !== 'archived') throw fail(409, `This run is ${row.status}, not archived, so it cannot be restored.`);
    const was = savedOf(row).archived_from;
    await setStatus(ctx, row, FINISHED.includes(was) ? was : 'done', null, null, { archived_from: null });
    return { ok: true, status: row.status };
  });
  const remove = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (['running', 'queued'].includes(row.status)) throw fail(409, 'This run is still running or queued. Cancel it first.');
    const others = (await rows(ctx)).filter((r) => r.session_id === row.session_id && r.plan_id !== row.plan_id);
    // The use-case rows are keyed by session and business domain: a run with a domain owns that domain's rows, a run without one owns the session's only when no other run shares it.
    const domain = text(row.plan.domain);
    if (domain || !others.length) {
      const scope = domain ? ' AND business_domain = :domain' : '';
      await sql(ctx, null, `DELETE FROM ${tableOf(ctx.inspireDatabase, '__inspire_usecases')} WHERE CAST(session_id AS STRING) = :session_id${scope}`, [str('session_id', row.session_id), ...(domain ? [str('domain', domain)] : [])], { quietMissing: true })
        .catch((err) => { if (!isMissingTable(err)) throw err; });
    }
    await sql(ctx, null, `DELETE FROM ${tableOf(ctx.inspireDatabase)} WHERE plan_id = :plan_id AND session_id = :session_id`, [str('plan_id', row.plan_id), str('session_id', row.session_id)]);
    return { ok: true, plan_id: row.plan_id };
  });
  // What the run built, read from the implement rows of its session. Unknown or missing table: nothing listed.
  async function assets(ctx) {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    const out = { apps: [], dashboards: [], genie: [] };
    let got = [];
    try {
      got = deps.sqlResultToObjects(await sql(ctx, null, `SELECT app_name, app_url, dashboard_id, dashboard_url, genie_space_id, genie_space_url FROM ${tableOf(ctx.inspireDatabase, IMPLEMENT_TABLE)} WHERE CAST(session_id AS STRING) = :session_id`, [str('session_id', row.session_id)], { quietMissing: true }));
    } catch (err) { if (!isMissingTable(err) && !isMissingColumnError(err)) throw err; }
    const add = (list, name, url) => { if (text(name) && !list.some((a) => a.name === text(name))) list.push({ name: text(name), url: text(url) || null }); };
    for (const r of got) { add(out.apps, r.app_name, r.app_url); add(out.dashboards, r.dashboard_id, r.dashboard_url); add(out.genie, r.genie_space_id, r.genie_space_url); }
    return out;
  }
  // RUN-3: the saved discovery cost. The LLM and DBU cost are what the run recorded in launch_json.cost (llm_usd, dbu_usd); a part nothing recorded is null, never a guess.
  async function savedCost(ctx) {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    const recorded = savedOf(row).cost || {};
    const tables = (row.plan.core_tables || []).length + (row.plan.context_tables || []).length;
    const llm = finite(recorded.llm_usd);
    const dbu = finite(recorded.dbu_usd);
    const manual = tables * RUN_COST_BASELINE.hours_per_table * RUN_COST_BASELINE.hourly_rate;
    const known = llm != null && dbu != null;
    const unknown = [llm == null ? 'llm_cost' : '', dbu == null ? 'dbu_cost' : ''].filter(Boolean);
    return { saved: known ? manual - (llm + dbu) : null, manual_estimate: manual, actual_cost: known ? llm + dbu : null,
      formula: `tables x hours_per_table x hourly_rate - (llm_cost + dbu_cost)${known ? '' : ` (${unknown.join(' and ')} not recorded for this run, so saved and actual_cost are unknown)`}`,
      inputs: { tables, ...RUN_COST_BASELINE, llm_cost: llm, dbu_cost: dbu, currency: 'USD' } };
  }

  const launch = (ctx) => serial(async () => {
    const runs = Array.isArray(ctx.runs) ? ctx.runs : [];
    if (!runs.length) throw fail(400, 'There are no runs to launch.');
    // The W7 planner cannot know the session yet and sends session_id "pending" (or none): the launch gives every run of it one new session id.
    // A removed link the wizard sends as { from, to } has no source; the person removed it, so it is stamped "user" before the schema check.
    const fresh = String(Date.now()) + String(Math.floor(Math.random() * 1e6));
    for (const run of runs) {
      const plan = run && run.plan;
      if (!plan || typeof plan !== 'object') continue;
      if (!text(plan.session_id) || text(plan.session_id).toLowerCase() === 'pending') {
        plan.session_id = fresh;
      }
      // plan_id keys the row: the wizard's "pending-<domain>" repeats in every launch of a person, so it takes the session id, whatever session id the client sent.
      if (text(plan.plan_id).startsWith('pending-')) plan.plan_id = `${plan.session_id}${text(plan.plan_id).slice('pending'.length)}`;
      if (Array.isArray(plan.removed_links)) plan.removed_links = plan.removed_links.map((l) => (l && typeof l === 'object' && !l.source ? { ...l, source: 'user' } : l));
    }
    const seen = new Set();
    for (const [i, run] of runs.entries()) {
      const problems = validatePlan(run && run.plan);
      if (problems.length) throw fail(400, `Run ${i + 1} is not a valid plan: ${problems.slice(0, 3).join('; ')}.`);
      if (seen.has(run.plan.plan_id)) throw fail(400, `Run ${i + 1} repeats plan_id ${run.plan.plan_id}.`);
      seen.add(run.plan.plan_id);
    }
    if (new Set(runs.map((r) => r.plan.session_id)).size !== 1) throw fail(400, 'All runs of one launch belong to one session.');
    const table = await ensure(ctx);
    // A planned Match run keeps its typed use cases in the plan; the Monitor boxes read them from __inspire_match_input, so they are written there too.
    const typed = runs.flatMap((r) => (r.plan.run_type === 'Match' ? r.plan.user_use_cases || [] : [])).filter((u) => text(u.text));
    const refNos = typed.map((u) => Number(u.ref));
    const inputNos = refNos.every(Number.isInteger) && new Set(refNos).size === refNos.length ? refNos : typed.map((_, i) => i + 1);
    if (typed.length) {
      const input = tableOf(ctx.inspireDatabase, '__inspire_match_input');
      await sql(ctx, null, `CREATE TABLE IF NOT EXISTS ${input} (session_id BIGINT, input_no INT, name STRING, description STRING, event_at TIMESTAMP)`);
      await sql(ctx, null, `INSERT INTO ${input} (session_id, input_no, name, description, event_at) VALUES ${typed.map((_, i) => `(CAST(:session_id AS BIGINT), ${inputNos[i]}, :n${i}, :d${i}, current_timestamp())`).join(', ')}`,
        [str('session_id', runs[0].plan.session_id), ...typed.flatMap((u, i) => [str(`n${i}`, text(u.text).slice(0, 300)), str(`d${i}`, text(u.text).slice(0, 2000))])]);
    }
    remember(ctx);
    const saved = JSON.stringify({ params: ctx.params || {}, notebook_path: ctx.notebookPath, cluster_id: ctx.clusterId, profile_id: ctx.profileId, ...(grantsAreHeld() ? { no_person_grants: true } : {}) });
    // One statement for every run: a plan row per statement made a 17-run launch wait minutes before any job started.
    await sql(ctx, null, `INSERT INTO ${table} (plan_id, session_id, plan_json, status, job_run_id, updated_at, owner, launch_json) VALUES ${runs.map((_, i) => `(:plan_id${i}, :session_id${i}, :plan_json${i}, :status${i}, CAST(NULL AS BIGINT), current_timestamp(), :owner${i}, :launch_json${i})`).join(', ')}`,
      runs.flatMap((run, i) => [str(`plan_id${i}`, run.plan.plan_id), str(`session_id${i}`, run.plan.session_id), str(`plan_json${i}`, JSON.stringify(run.plan)),
        str(`status${i}`, run.selected === false ? 'deferred' : 'queued'), str(`owner${i}`, lower(ctx.owner)), str(`launch_json${i}`, saved)]));
    const after = await advance(ctx, runs[0].plan.session_id);
    return { session_id: runs[0].plan.session_id, runs: after.filter((r) => seen.has(r.plan_id)).map((r) => ({ plan_id: r.plan_id, status: r.status, job_run_id: r.job_run_id ?? null, ...(r.status === 'failed' ? { reason: text(savedOf(r).reason) } : {}) })) };
  });

  // The plan tables of the deferred runs that no longer exist, one information_schema read per catalog. Names compare in lower case (Unity Catalog
  // keeps them lower case; a plan may not). A read is kept MISSING_TTL_MS per (owner, catalog, schemas) so a polling page costs one read a minute.
  // A failed check lists none (never a guess).
  async function missingOf(ctx, deferred) {
    const wanted = new Map();
    for (const r of deferred) for (const t of [...(r.plan.core_tables || []), ...(r.plan.context_tables || [])]) {
      const [catalog, schema, name] = String(t).toLowerCase().split('.');
      if (catalog && schema && name) wanted.set(String(t).toLowerCase(), { catalog, schema, name });
    }
    const present = new Set();
    const failed = new Set();
    for (const catalog of new Set([...wanted.values()].map((w) => w.catalog))) {
      const schemas = [...new Set([...wanted.values()].filter((w) => w.catalog === catalog).map((w) => w.schema))].sort();
      const key = JSON.stringify([lower(ctx.owner), catalog, schemas]);
      const hit = missingCache.get(key);
      if (hit && now().getTime() - hit.at < MISSING_TTL_MS) {
        if (hit.failed) failed.add(catalog); else hit.present.forEach((p) => present.add(p));
        continue;
      }
      try {
        const got = deps.sqlResultToObjects(await sql(ctx, ctx.owner, `SELECT table_schema, table_name FROM \`${catalog.replace(/`/g, '')}\`.information_schema.tables WHERE lower(table_schema) IN (${schemas.map((s) => `'${s.replace(/'/g, "''")}'`).join(', ')})`));
        const names = got.map((g) => `${catalog}.${lower(g.table_schema)}.${lower(g.table_name)}`);
        missingCache.set(key, { at: now().getTime(), present: names, failed: false });
        names.forEach((n) => present.add(n));
      } catch (_) { failed.add(catalog); missingCache.set(key, { at: now().getTime(), present: [], failed: true }); }
    }
    return (r) => [...(r.plan.core_tables || []), ...(r.plan.context_tables || [])]
      .filter((t) => { const w = wanted.get(String(t).toLowerCase()); return w && !failed.has(w.catalog) && !present.has(String(t).toLowerCase()); });
  }

  // The step rows of every plan of these sessions, one read: a planned run's __inspire_step rows carry result_json.plan_id. Answers Map(plan_id -> rows).
  // A missing step table or a failed read gives no rows (0 of 0), never a guess.
  async function stepsOf(ctx, sessionIds) {
    const byPlan = new Map();
    if (!sessionIds.length) return byPlan;
    const ids = sessionIds.map((s) => `'${String(s).replace(/'/g, "''")}'`).join(', ');
    try {
      const got = deps.sqlResultToObjects(await sql(ctx, null, `SELECT step_id, session_id, stage_name, status, result_json:plan_id AS plan_id, result_json:event_at AS event_at, last_updated FROM ${tableOf(ctx.inspireDatabase, STEP_TABLE)} WHERE session_id IN (${ids}) AND result_json:plan_id IS NOT NULL`));
      for (const r of got) { const k = text(r.plan_id); if (!byPlan.has(k)) byPlan.set(k, []); byPlan.get(k).push(r); }
    } catch (_) { /* no step table yet, or a failed read: every run shows 0 of 0 */ }
    return byPlan;
  }

  // One aggregate query per page load for every listed session (and the one asked for): { session_id: { hit_pct, saved_usd } }, absent for 0 rows.
  async function cacheOf(ctx, sessions) {
    const ids = [...new Set(sessions.filter(Boolean))].sort();
    const out = {};
    if (!ids.length) return out;
    const stmt = ledgerStatement(ctx.inspireDatabase, ids);
    const missingAt = ledgerMissing.get(stmt.table);
    if (missingAt == null || now().getTime() - missingAt >= LEDGER_MEMO_MS) {
      try {
        for (const r of deps.sqlResultToObjects(await sql(ctx, null, stmt.sql, stmt.parameters))) {
          const read = finite(r.cache_read);
          const total = finite(r.input_total);
          const active = read > 0 || finite(r.cache_write) > 0; // 0 read and 0 write: the endpoint reported no cache data
          const saved = finite(r.saved_usd);
          out[String(r.session_id)] = total && read != null && active ? { hit_pct: Math.round((read / total) * 100), saved_usd: saved } : { ...UNKNOWN_CACHE };
        }
        return out;
      } catch (err) {
        if (!isMissingTable(err) && !isMissingColumnError(err)) console.warn(`run plan cache read failed: ${String((err && err.message) || err).slice(0, 200)}`);
        else ledgerMissing.set(stmt.table, now().getTime());
      }
    }
    for (const id of ids) out[id] = { ...UNKNOWN_CACHE };
    return out;
  }

  async function listAll(ctx) {
    const runs = await list(ctx);
    const cache = await cacheOf(ctx, [...runs.map((r) => r.session_id), ctx.sessionId]);
    return { runs: runs.map((r) => ({ ...r, cache: cache[r.session_id] || null })), cache };
  }

  async function list(ctx) {
    const mineRows = (await rows(ctx)).filter((r) => lower(r.owner) === lower(ctx.owner) && (!ctx.sessionId || r.session_id === ctx.sessionId) && (r.status !== 'archived' || ctx.includeArchived)).sort(byPlan);
    const missing = await missingOf(ctx, mineRows.filter((r) => r.status === 'deferred'));
    remember(ctx);
    const steps = await stepsOf(ctx, [...new Set(mineRows.map((r) => r.session_id))]);
    return Promise.all(mineRows.map(async (r) => {
      let progress = { done: 0, total: 0, percent: 0 };
      if (r.status !== 'deferred' && r.status !== 'queued') progress = runProgressOf(steps.get(r.plan_id), r.status === 'running');
      if (r.status === 'running' && r.job_run_id != null) {
        const got = await deps.readRun(ctx.reqFor(lower(r.owner) || null), r.job_run_id).catch(() => null);
        const state = (got && got.ok && got.data && got.data.state) || {};
        // The read settles a run Databricks has ended (no wait for the timer), so the page never shows a dead run as running.
        await settle(ctx, r, got);
        progress = { ...progress, life_cycle_state: state.life_cycle_state || 'UNKNOWN', result_state: state.result_state || null, state_message: state.state_message || '' };
      }
      return { plan_id: r.plan_id, session_id: r.session_id, status: r.status, label: LABELS[r.status] || text(r.status), job_run_id: r.job_run_id == null ? null : String(r.job_run_id), reason: r.status === 'failed' ? text(savedOf(r).reason) : text(r.plan.reason), run_type: r.plan.run_type || null,
        order: Number.isFinite(r.order) ? r.order : null, domain: r.plan.domain || '', business_name: text((savedOf(r).params || {})['00_business_name']), core_tables: r.plan.core_tables || [], context_tables: r.plan.context_tables || [], subdomains: r.plan.subdomains || [], updated_at: r.updated_at || null, progress, missing_tables: r.status === 'deferred' ? missing(r) : [] };
    }));
  }

  return { tick, tickAll, start, defer, move, cancel, archive, restore, remove, assets, savedCost, launch, list, listAll, validatePlan };
}

// ---- routes ---------------------------------------------------------------------------------------------------------------------------

function registerRunPlanRoutes(app, deps, { requireToken, appReqFor, person, defaults }) {
  const plans = createRunPlans(deps);
  const sendFailure = (res, err) => {
    const code = err && Number.isFinite(err.statusCode) ? err.statusCode : 500;
    if (code >= 500) console.warn(`run plan route failed: ${String(err && err.message).slice(0, 300)}`);
    res.status(code).json({ error: err && err.message ? err.message : 'The run plan request failed.' });
  };
  const ctxOf = async (req, extra = {}) => {
    const reqFor = await appReqFor();
    const source = { ...(req.query || {}), ...(req.body || {}) };
    const owner = person(req);
    return { inspireDatabase: text(source.inspire_database), warehouseId: text(source.warehouse_id), owner,
      reqFor: (who) => (!who || lower(who) === lower(owner) ? req : reqFor(who)), ...extra };
  };
  // Each route is a literal app.get/app.post call so the route-policy scan (routePolicy.routesInSource) sees it.
  const handle = (work) => async (req, res) => {
    try { res.json(await work(req)); } catch (err) { sendFailure(res, err); }
  };
  // advance=1 (the pages' own poll) ticks as the person first: a run the timer could not launch (it has no sign-in to check reads with) starts here.
  app.get('/api/inspire/runplans', requireToken, handle(async (req) => { const ctx = await ctxOf(req, { sessionId: text(req.query && req.query.session_id), includeArchived: text(req.query && req.query.include) === 'archived' }); if (req.query && req.query.advance === '1') await plans.tick(ctx); return plans.listAll(ctx); }));
  app.post('/api/inspire/runplans/launch', requireToken, LB.answered('runplans-launch', handle(async (req) => {
    const b = req.body || {};
    return plans.launch(await ctxOf(req, { runs: b.runs, params: b.params && typeof b.params === 'object' ? { ...b.params, '02_inspire_database': text(b.inspire_database) } : { '02_inspire_database': text(b.inspire_database) },
      notebookPath: text(b.notebook_path), clusterId: text(b.cluster_id), profileId: text(b.profile_id) }));
  })));
  app.post('/api/inspire/runplans/start', requireToken, LB.answered('runplans-start', handle(async (req) => plans.start(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId), sessionId: text((req.body || {}).session_id) })))));
  app.post('/api/inspire/runplans/defer', requireToken, handle(async (req) => plans.defer(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId), sessionId: text((req.body || {}).session_id) }))));
  app.post('/api/inspire/runplans/move', requireToken, handle(async (req) => plans.move(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId), sessionId: text((req.body || {}).session_id), direction: text((req.body || {}).direction) }))));
  app.post('/api/inspire/runplans/cancel', requireToken, handle(async (req) => plans.cancel(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId), sessionId: text((req.body || {}).session_id) }))));
  const planCtx = async (req) => ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId || (req.query || {}).planId), sessionId: text((req.body || {}).session_id) });
  app.post('/api/inspire/runplans/archive', requireToken, handle(async (req) => plans.archive(await planCtx(req))));
  app.post('/api/inspire/runplans/restore', requireToken, handle(async (req) => plans.restore(await planCtx(req))));
  app.post('/api/inspire/runplans/delete', requireToken, handle(async (req) => plans.remove(await planCtx(req))));
  app.get('/api/inspire/runplans/assets', requireToken, handle(async (req) => plans.assets(await planCtx(req))));
  app.get('/api/inspire/runplans/saved_cost', requireToken, handle(async (req) => plans.savedCost(await planCtx(req))));
  app.post('/api/inspire/runplans/tick', requireToken, handle(async (req) => { await plans.tick(await ctxOf(req)); return { ok: true }; }));
  // The timer: with no browser open the queue still moves. reqFor(owner) is a request of the App's own, carrying the owner as the launcher.
  const startTimer = (everyMs = 30000) => {
    const timer = setInterval(async () => {
      const { inspireDatabase, warehouseId } = defaults();
      await plans.tickAll({ reqFor: await appReqFor(), defaults: inspireDatabase && warehouseId ? [{ inspireDatabase, warehouseId }] : [] }).catch((err) => console.warn(`run plan tick: ${String(err.message).slice(0, 200)}`));
    }, everyMs);
    if (timer.unref) timer.unref();
    return timer;
  };
  return { plans, startTimer, ctxOf };
}

module.exports = { createRunPlans, registerRunPlanRoutes, validatePlan, planIdOf, MAX_RUNNING, RUN_COST_BASELINE, LLM_USD_PER_MTOK, DBU_RATES };
