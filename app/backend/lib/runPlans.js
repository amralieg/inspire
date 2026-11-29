// REQ-587 (d6) run plans: the plan store (<inspire_db>.__inspire_run_plans, one row per run) and the launcher queue.
//   POST /api/inspire/runplans/launch  { inspire_database, warehouse_id, params, notebook_path, cluster_id, profile_id, runs: [{ selected, plan }] }
//        every plan is checked against app/shared/run_plan.schema.json first (400, nothing stored); selected runs are stored queued, the rest deferred.
//   GET  /api/inspire/runplans?inspire_database&warehouse_id[&session_id]   the person's runs with state and progress
//   POST /api/inspire/runplans/start   { planId }   deferred -> queued, and it runs when the session has a free slot
//   POST /api/inspire/runplans/cancel  { planId }
//   POST /api/inspire/runplans/tick    advance the queue now (the App also ticks on a timer, so it moves with no browser open)
// A run is launched through deps.launchRun (the launch form's own checks and job). The job gets 14_session_id and one "- RUN PLAN: <plan_id>" line
// in 08_generation_instructions; the plan itself stays in the store and is never sent inline. At most MAX_RUNNING runs run per session.
const schema = require('../../shared/run_plan.schema.json');
const { isMissingColumnError } = require('./inspireImplement');

const MAX_RUNNING = 2;
const TABLE = '__inspire_run_plans';
const LEDGER = '__inspire_step_ledger';
const LINE = '- RUN PLAN: ';
const ENDED_STATE = { SUCCESS: 'done', CANCELED: 'cancelled', CANCELLED: 'cancelled' };
const ENDED = new Set(['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED']);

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
    if (node.minItems && value.length < node.minItems) problems.push(`${at} needs at least ${node.minItems} item(s)`);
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
const validatePlan = (plan) => check(schema, plan, 'plan', []);

// ---- the store ----------------------------------------------------------------------------------------------------------------------

function tableOf(inspireDatabase) {
  const parts = text(inspireDatabase).split('.');
  if (parts.length !== 2 || parts.some((p) => !p || /[`\u0000-\u001f\u007f]/.test(p))) throw fail(400, 'inspire_database must be catalog.schema.');
  return `\`${parts[0]}\`.\`${parts[1]}\`.\`${TABLE}\``;
}
const isMissingTable = (err) => /TABLE_OR_VIEW_NOT_FOUND|does not exist|cannot be found/i.test(String((err && err.message) || ''));
const str = (name, value) => ({ name, value: value == null ? null : String(value), type: 'STRING' });
const UNKNOWN_CACHE = { hit_pct: null, saved_usd: null };
const finite = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// REQ-592: the prompt-cache figures of a session, from the step ledger the agent writes (cache_read_tokens, cache_write_tokens, cache_saved_usd, and tokens_in =
// uncached input). Rows whose counts are estimates, or whose cache columns are NULL, are left out of the sums: no such row means unknown.
function ledgerStatement(inspireDatabase, sessions) {
  const parts = text(inspireDatabase).split('.');
  const table = `\`${parts[0]}\`.\`${parts[1]}\`.\`${LEDGER}\``;
  const real = '(tokens_estimated IS NOT TRUE AND cache_read_tokens IS NOT NULL)';
  const names = sessions.map((_, i) => `:s${i}`).join(', ');
  return {
    table,
    sql: `SELECT CAST(session_id AS STRING) AS session_id, COUNT(*) AS n_rows, SUM(CASE WHEN ${real} THEN cache_read_tokens END) AS cache_read, `
      + `SUM(CASE WHEN ${real} THEN COALESCE(tokens_in, 0) + cache_read_tokens + COALESCE(cache_write_tokens, 0) END) AS input_total, `
      + `SUM(CASE WHEN ${real} THEN cache_saved_usd END) AS saved_usd FROM ${table} WHERE CAST(session_id AS STRING) IN (${names}) GROUP BY session_id`,
    parameters: sessions.map((s, i) => str(`s${i}`, s)),
  };
}

function createRunPlans(deps) {
  let chain = Promise.resolve();
  const serial = (work) => { const run = chain.then(work, work); chain = run.catch(() => {}); return run; };
  const now = () => (deps.now ? deps.now() : new Date());
  // One memo per ledger table whose cache columns (or the table) are not there yet: { table: ms when it was seen }. It expires, because the first run
  // after a fresh install creates the ledger and its cache columns.
  const LEDGER_MEMO_MS = 5 * 60 * 1000;
  const ledgerMissing = new Map();

  const sql = async (ctx, owner, statement, parameters) => {
    const req = ctx.reqFor(owner || null);
    return deps.executeSql(req.dbHost, req.dbToken, ctx.warehouseId, statement, parameters);
  };
  async function ensure(ctx) {
    const table = tableOf(ctx.inspireDatabase);
    await sql(ctx, null, `CREATE TABLE IF NOT EXISTS ${table} (plan_id STRING, session_id STRING, plan_json STRING, status STRING, job_run_id BIGINT, updated_at TIMESTAMP, owner STRING, launch_json STRING)`);
    await deps.ensureTableColumns(ctx.reqFor(null).dbHost, ctx.reqFor(null).dbToken, ctx.warehouseId, table, [['owner', 'STRING'], ['launch_json', 'STRING']]);
    return table;
  }
  async function rows(ctx) {
    try {
      const got = deps.sqlResultToObjects(await sql(ctx, null, `SELECT plan_id, session_id, plan_json, status, job_run_id, updated_at, owner, launch_json FROM ${tableOf(ctx.inspireDatabase)}`));
      return got.map((r) => {
        let plan = {};
        try { plan = JSON.parse(r.plan_json); } catch (_) { /* a row whose plan cannot be read keeps its status and is sorted last */ }
        return { ...r, plan, order: Number.isInteger(plan.order) ? plan.order : Infinity };
      });
    } catch (err) {
      if (isMissingTable(err)) return [];
      throw err;
    }
  }
  const byPlan = (a, b) => (a.session_id < b.session_id ? -1 : a.session_id > b.session_id ? 1 : (a.order - b.order) || (a.plan_id < b.plan_id ? -1 : 1));
  async function setStatus(ctx, row, status, jobRunId) {
    const parameters = [str('plan_id', row.plan_id), str('status', status)];
    if (jobRunId != null) parameters.push(str('job_run_id', jobRunId));
    await sql(ctx, null, `UPDATE ${tableOf(ctx.inspireDatabase)} SET status = :status, updated_at = current_timestamp()${jobRunId != null ? ', job_run_id = CAST(:job_run_id AS BIGINT)' : ''} WHERE plan_id = :plan_id`, parameters);
    row.status = status;
    if (jobRunId != null) row.job_run_id = String(jobRunId);
  }

  // The launch body of one stored run: the settings saved with the launch, this run's tables and Advanced values, and the RUN PLAN line.
  function bodyOf(row) {
    let saved = {};
    try { saved = JSON.parse(row.launch_json || '{}') || {}; } catch (_) { /* no saved settings */ }
    const plan = row.plan;
    const params = { ...(saved.params || {}), ...(plan.advanced || {}), '14_session_id': text(row.session_id) };
    const own = text(params['08_generation_instructions']).split('\n').filter((l) => !l.startsWith(LINE)).join('\n').trim();
    params['08_generation_instructions'] = `${own ? `${own}\n` : ''}${LINE}${row.plan_id}`;
    const tables = [...(plan.core_tables || []), ...(plan.context_tables || [])];
    if (tables.length && !text(params['01_uc_metadata'])) params['01_uc_metadata'] = tables.join(',');
    if (plan.domain && !text(params['00_business_name'])) params['00_business_name'] = plan.domain;
    return { params, notebook_path: saved.notebook_path, cluster_id: saved.cluster_id, profile_id: saved.profile_id };
  }

  async function launchOne(ctx, row) {
    let got;
    try {
      got = await deps.launchRun(ctx.reqFor(lower(row.owner) || null), bodyOf(row));
    } catch (err) {
      got = { status: err.statusCode || 500, body: { error: err.message } };
    }
    if (got && got.status < 400 && got.body && got.body.run_id != null) return setStatus(ctx, row, 'running', got.body.run_id);
    console.warn(`run plan ${row.plan_id}: the launch failed (${text(got && got.body && got.body.error).slice(0, 200) || `HTTP ${got && got.status}`})`);
    return setStatus(ctx, row, 'failed');
  }

  // One pass: settle the running runs from Databricks, then fill the free slots of each session in plan order.
  async function advance(ctx, onlySession) {
    const all = (await rows(ctx)).filter((r) => !onlySession || r.session_id === onlySession).sort(byPlan);
    for (const row of all.filter((r) => r.status === 'running' && r.job_run_id != null)) {
      const got = await deps.readRun(ctx.reqFor(lower(row.owner) || null), row.job_run_id).catch(() => null);
      const state = got && got.ok && got.data && got.data.state;
      if (!state || !ENDED.has(state.life_cycle_state)) continue;
      await setStatus(ctx, row, ENDED_STATE[state.result_state] || 'failed');
    }
    const sessions = [...new Set(all.map((r) => r.session_id))];
    for (const session of sessions) {
      const mine = all.filter((r) => r.session_id === session);
      let free = MAX_RUNNING - mine.filter((r) => r.status === 'running').length;
      for (const row of mine.filter((r) => r.status === 'queued')) {
        if (free <= 0) break;
        await launchOne(ctx, row);
        if (row.status === 'running') free -= 1;
      }
    }
    return all;
  }
  const tick = (ctx) => serial(async () => { await advance(ctx); });

  async function mine(ctx, planId, owner) {
    const row = (await rows(ctx)).find((r) => r.plan_id === planId);
    if (!row || lower(row.owner) !== lower(owner)) throw fail(404, 'Inspire has no such run for you.');
    return row;
  }

  const start = (ctx) => serial(async () => {
    const row = await mine(ctx, ctx.planId, ctx.owner);
    if (row.status !== 'deferred') throw fail(409, `This run is ${row.status}, so it cannot be started.`);
    await setStatus(ctx, row, 'queued');
    const after = (await advance(ctx, row.session_id)).find((r) => r.plan_id === row.plan_id);
    return { plan_id: row.plan_id, status: after.status };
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

  const launch = (ctx) => serial(async () => {
    const runs = Array.isArray(ctx.runs) ? ctx.runs : [];
    if (!runs.length) throw fail(400, 'There are no runs to launch.');
    // The W7 planner cannot know the session yet and sends session_id "pending" (or none): the launch gives every run of it one new session id.
    // A removed link the wizard sends as { from, to } has no source; the person removed it, so it is stamped "user" before the schema check.
    const fresh = String(Date.now()) + String(Math.floor(Math.random() * 1e6));
    for (const run of runs) {
      const plan = run && run.plan;
      if (!plan || typeof plan !== 'object') continue;
      if (!text(plan.session_id) || text(plan.session_id).toLowerCase() === 'pending') plan.session_id = fresh;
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
    const saved = JSON.stringify({ params: ctx.params || {}, notebook_path: ctx.notebookPath, cluster_id: ctx.clusterId, profile_id: ctx.profileId });
    for (const run of runs) {
      await sql(ctx, null, `INSERT INTO ${table} (plan_id, session_id, plan_json, status, job_run_id, updated_at, owner, launch_json) VALUES (:plan_id, :session_id, :plan_json, :status, CAST(NULL AS BIGINT), current_timestamp(), :owner, :launch_json)`,
        [str('plan_id', run.plan.plan_id), str('session_id', run.plan.session_id), str('plan_json', JSON.stringify(run.plan)),
          str('status', run.selected ? 'queued' : 'deferred'), str('owner', lower(ctx.owner)), str('launch_json', saved)]);
    }
    const after = await advance(ctx, runs[0].plan.session_id);
    return { session_id: runs[0].plan.session_id, runs: after.filter((r) => seen.has(r.plan_id)).map((r) => ({ plan_id: r.plan_id, status: r.status, job_run_id: r.job_run_id ?? null })) };
  });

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
          const saved = finite(r.saved_usd);
          out[String(r.session_id)] = total && read != null ? { hit_pct: Math.round((read / total) * 100), saved_usd: saved } : { ...UNKNOWN_CACHE };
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
    const mineRows = (await rows(ctx)).filter((r) => lower(r.owner) === lower(ctx.owner) && (!ctx.sessionId || r.session_id === ctx.sessionId)).sort(byPlan);
    return Promise.all(mineRows.map(async (r) => {
      let progress = null;
      if (r.status === 'running' && r.job_run_id != null) {
        const got = await deps.readRun(ctx.reqFor(lower(r.owner) || null), r.job_run_id).catch(() => null);
        const state = (got && got.ok && got.data && got.data.state) || {};
        progress = { life_cycle_state: state.life_cycle_state || 'UNKNOWN', result_state: state.result_state || null, state_message: state.state_message || '' };
      }
      return { plan_id: r.plan_id, session_id: r.session_id, status: r.status, job_run_id: r.job_run_id == null ? null : String(r.job_run_id), run_type: r.plan.run_type || null,
        order: Number.isFinite(r.order) ? r.order : null, domain: r.plan.domain || '', core_tables: r.plan.core_tables || [], updated_at: r.updated_at || null, progress };
    }));
  }

  return { tick, start, cancel, launch, list, listAll, validatePlan };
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
  app.get('/api/inspire/runplans', requireToken, handle(async (req) => plans.listAll(await ctxOf(req, { sessionId: text(req.query && req.query.session_id) }))));
  app.post('/api/inspire/runplans/launch', requireToken, handle(async (req) => {
    const b = req.body || {};
    return plans.launch(await ctxOf(req, { runs: b.runs, params: b.params && typeof b.params === 'object' ? { ...b.params, '02_inspire_database': text(b.inspire_database) } : { '02_inspire_database': text(b.inspire_database) },
      notebookPath: text(b.notebook_path), clusterId: text(b.cluster_id), profileId: text(b.profile_id) }));
  }));
  app.post('/api/inspire/runplans/start', requireToken, handle(async (req) => plans.start(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId) }))));
  app.post('/api/inspire/runplans/cancel', requireToken, handle(async (req) => plans.cancel(await ctxOf(req, { planId: text((req.body || {}).plan_id || (req.body || {}).planId) }))));
  app.post('/api/inspire/runplans/tick', requireToken, handle(async (req) => { await plans.tick(await ctxOf(req)); return { ok: true }; }));
  // The timer: with no browser open the queue still moves. reqFor(owner) is a request of the App's own, carrying the owner as the launcher.
  const startTimer = (everyMs = 30000) => {
    const timer = setInterval(async () => {
      const { inspireDatabase, warehouseId } = defaults();
      if (inspireDatabase && warehouseId) await plans.tick({ inspireDatabase, warehouseId, reqFor: await appReqFor() }).catch((err) => console.warn(`run plan tick: ${String(err.message).slice(0, 200)}`));
    }, everyMs);
    if (timer.unref) timer.unref();
    return timer;
  };
  return { plans, startTimer };
}

module.exports = { createRunPlans, registerRunPlanRoutes, validatePlan, MAX_RUNNING };
