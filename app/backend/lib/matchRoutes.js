// c33 base STUB (lane C owns this file). REQ-578, REQ-579 Match existing use cases to data (a run of its own, REQ-579).
// Contract (agreed with the agent; report_json shape in app/frontend/src/lib/startWizard.js):
//   POST /api/inspire/match/start    { inspire_database, warehouse_id, business_name, use_cases: [{ input_no, name, description }], params }
//        Mints a session id, writes <inspire_db>.__inspire_match_input (session_id, input_no, name, description, event_at), then launches
//        through deps.launchRun with 15_operation='Match Use Cases', 19_match_phase='match', 14_session_id set. Answers { session_id, run_id }.
//   GET  /api/inspire/match/result   ?inspire_database&warehouse_id&session_id[&run_id]
//        Answers { state: 'none'|'running'|'done'|'failed', inputs: [{ input_no, name, description }] (from __inspire_match_input),
//                  reports: Report[] (from __inspire_match.report_json, latest event_at per input_no),
//                  decisions: [{ input_no, piece_no, decision, event_at }] (from __inspire_match_decision, latest event_at per piece wins) }.
//        state 'none' means the session has no match input (not a Match run): the Monitor and Review pages then show nothing extra.
//        With run_id the state follows the job run (deps.readRun); without it, 'done' once every input has a report.
//   POST /api/inspire/match/decision { inspire_database, warehouse_id, session_id, input_no, piece_no, decision: keep|drop|use_known_data }
//        Appends one row to __inspire_match_decision. Answers { ok: true }.
//   POST /api/inspire/match/accept   { inspire_database, warehouse_id, session_id, params }
//        Phase 2: launches with 19_match_phase='accept' in the same session. Answers { session_id, run_id }.
// deps: same as wizPlanRoutes.js.

const { splitInspireDatabase, INSPIRE_DB_SHAPE } = require('./sqlInputs');
const LB = require('./launchBoard');
const { isInt64Id } = require('./int64Id');
const { parseExactJson } = require('./exactJson');
const { isMissingObjectError } = require('./inspireFeedback');
const { pieceDecisionProblem } = require('./matchDecision');

const MATCH_INPUT_MAX = 50;
const DECISIONS = ['keep', 'drop', 'use_known_data'];
const NAME_MAX = 300;
const DESCRIPTION_MAX = 2000;
const MATCH_OPERATION = 'Match Use Cases';

const str = (v) => (v == null ? '' : String(v).trim());
const fail = (res, status, error) => res.status(status).json({ error });
const tableOf = (db, name) => { const d = splitInspireDatabase(db); return d ? `\`${d.catalog}\`.\`${d.schema}\`.\`${name}\`` : null; };
const positiveInt = (v) => { const n = typeof v === 'number' ? v : (/^\d+$/.test(str(v)) ? Number(v) : NaN); return Number.isSafeInteger(n) && n >= 1 ? n : null; };
const newSessionId = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
const atOf = (row) => { const t = Date.parse(str(row.event_at)); return Number.isFinite(t) ? t : 0; };

const INPUT_DDL = (t) => `CREATE TABLE IF NOT EXISTS ${t} (session_id BIGINT, input_no INT, name STRING, description STRING, event_at TIMESTAMP)`;
const DECISION_DDL = (t) => `CREATE TABLE IF NOT EXISTS ${t} (session_id BIGINT, input_no INT, piece_no INT, decision STRING, event_at TIMESTAMP)`;

// Latest row per key by event_at; on a tie the later row in the answer wins.
function latestBy(rows, keyOf) {
  const best = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    const held = best.get(key);
    if (!held || atOf(row) >= atOf(held)) best.set(key, row);
  }
  return [...best.values()];
}

function registerMatchRoutes(app, deps) {
  const { requireToken, executeSql, sqlResultToObjects, launchRun, launchPlan, readRun } = deps;

  const run = (req, warehouse, sql, parameters = null) => executeSql(req.dbHost, req.dbToken, warehouse, sql, parameters);
  const where = (src) => {
    const db = str(src.inspire_database);
    const warehouse = str(src.warehouse_id);
    if (!splitInspireDatabase(db)) return { error: INSPIRE_DB_SHAPE };
    if (!warehouse) return { error: 'warehouse_id is required.' };
    return { db, warehouse };
  };
  const sessionOf = (src) => {
    const id = str(src.session_id);
    return isInt64Id(id) ? { id } : { error: 'session_id must be a numeric go/inspire session id.' };
  };
  // C90-ACCEPT-DOUBLE (REQ-1364): one match run at a time per key. The board only joins a press while the launch is starting; once it answered, a repeat press
  // used to start a second run. This keeps the key's run id and asks the workspace (readRun) whether it still runs: a repeat answers 409 with that run id.
  // The marker is set before the first await, so two presses together reach the guard. A run that ended (or cannot be read) frees the key.
  const live = new Map();
  const ENDED = ['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'];
  const oneRun = (name, keyOf, handler) => LB.answered(name, async (req, res) => {
    const key = `${LB.launcherKey(req)}|${keyOf(req)}`;
    const held = live.get(key);
    if (held) {
      let still = true;
      if (held.runId && readRun) {
        const got = await readRun(req, held.runId).catch(() => null);
        const life = str(got && got.data && got.data.state && got.data.state.life_cycle_state);
        still = !!(got && got.ok !== false && life && !ENDED.includes(life));
      }
      if (still || live.get(key) !== held) return res.status(409).json({ error: 'go/inspire is already running this match: nothing was started again.', state: 'running', ...(held.runId ? { run_id: held.runId } : {}) });
    }
    const mine = { runId: null };
    live.set(key, mine);
    const spy = { status(code) { res.status(code); return spy; }, json(data) { if (data && data.run_id) mine.runId = data.run_id; return res.json(data); } };
    try {
      await handler(req, spy);
    } finally {
      if (!mine.runId && live.get(key) === mine) live.delete(key);
    }
  }, keyOf, { joinOnlyTold: true });

  const launched = (res, out, sessionId) => {
    if (out.status !== 200 || !out.body) return fail(res, out.status >= 400 ? out.status : 500, str(out.body && out.body.error) || 'go/inspire could not start the match run.');
    const { run_id: runId, warnings } = out.body;
    return res.json({ session_id: sessionId, run_id: runId, ...(warnings && warnings.length ? { warnings } : {}) });
  };
  const launchParams = (params, db, sessionId, phase, business) => ({
    ...(params && typeof params === 'object' && !Array.isArray(params) ? params : {}),
    ...(business ? { '00_business_name': business } : {}),
    '02_inspire_database': db, '14_session_id': sessionId, '15_operation': MATCH_OPERATION, '19_match_phase': phase,
  });

  app.post('/api/inspire/match/start', requireToken, oneRun('match-start', LB.bodyKey('match-start'), async (req, res) => {
    try {
      const body = req.body || {};
      const at = where(body);
      if (at.error) return fail(res, 400, at.error);
      const business = str(body.business_name);
      if (!business) return fail(res, 400, 'business_name is required.');
      const given = Array.isArray(body.use_cases) ? body.use_cases : [];
      if (!given.length) return fail(res, 400, 'Add at least one use case to match.');
      if (given.length > MATCH_INPUT_MAX) return fail(res, 400, `Match at most ${MATCH_INPUT_MAX} use cases in one run; this has ${given.length}.`);
      const cases = given.map((u, i) => ({ input_no: i + 1, name: str(u && u.name).slice(0, NAME_MAX), description: str(u && u.description).slice(0, DESCRIPTION_MAX) }));
      const blank = cases.find((u) => !u.name);
      if (blank) return fail(res, 400, `Use case ${blank.input_no} has no name.`);
      const sessionId = newSessionId();
      const table = tableOf(at.db, '__inspire_match_input');
      await run(req, at.warehouse, INPUT_DDL(table));
      const parameters = [{ name: 'session_id', value: sessionId, type: 'BIGINT' }];
      const values = cases.map((u) => {
        parameters.push({ name: `n${u.input_no}`, value: u.name, type: 'STRING' }, { name: `d${u.input_no}`, value: u.description, type: 'STRING' });
        return `(:session_id, ${u.input_no}, :n${u.input_no}, :d${u.input_no}, current_timestamp())`;
      });
      await run(req, at.warehouse, `INSERT INTO ${table} (session_id, input_no, name, description, event_at) VALUES ${values.join(', ')}`, parameters);
      const params = launchParams(body.params, at.db, sessionId, 'match', business);
      const plan = { plan_version: 1, plan_id: `match-${sessionId}`, session_id: sessionId, run_type: 'Match', domain: business, core_tables: [], planned_at: new Date().toISOString() };
      const out = await launchPlan(req, { runs: [{ selected: true, plan }], params, notebookPath: str(body.notebook_path), clusterId: str(body.cluster_id) });
      const first = out.runs[0];
      if (first.status === 'failed') return fail(res, 502, first.reason || 'go/inspire could not start the match run.');
      return res.json({ session_id: sessionId, run_id: first.job_run_id });
    } catch (err) {
      return fail(res, err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500, str(err.message) || 'go/inspire could not start the match run.');
    }
  }));

  app.get('/api/inspire/match/result', requireToken, async (req, res) => {
    try {
      const at = where(req.query || {});
      if (at.error) return fail(res, 400, at.error);
      const session = sessionOf(req.query || {});
      if (session.error) return fail(res, 400, session.error);
      const parameters = [{ name: 'session_id', value: session.id, type: 'BIGINT' }];
      const read = async (name, columns) => {
        try {
          return sqlResultToObjects(await run(req, at.warehouse, `SELECT ${columns} FROM ${tableOf(at.db, name)} WHERE session_id = :session_id`, parameters));
        } catch (err) {
          if (isMissingObjectError(err)) return null;
          throw err;
        }
      };
      const none = { state: 'none', inputs: [], reports: [], decisions: [], accepted: [] };
      const inputRows = await read('__inspire_match_input', 'session_id, input_no, name, description, event_at');
      if (!inputRows || !inputRows.length) return res.json(none);
      const inputs = latestBy(inputRows, (r) => Number(r.input_no)).map((r) => ({ input_no: Number(r.input_no), name: str(r.name), description: str(r.description) }))
        .sort((a, b) => a.input_no - b.input_no);
      const reportRows = (await read('__inspire_match', 'session_id, input_no, report_json, verdict, confidence, event_at')) || [];
      const reports = latestBy(reportRows, (r) => Number(r.input_no)).map((r) => {
        try { const doc = parseExactJson(r.report_json); return doc && typeof doc === 'object' ? { ...doc, input_no: Number(r.input_no) } : null; } catch { return null; }
      }).filter(Boolean).sort((a, b) => a.input_no - b.input_no);
      const decisionRows = (await read('__inspire_match_decision', 'session_id, input_no, piece_no, decision, event_at')) || [];
      const decisions = latestBy(decisionRows, (r) => `${Number(r.input_no)}:${Number(r.piece_no)}`)
        .map((r) => ({ input_no: Number(r.input_no), piece_no: Number(r.piece_no), decision: str(r.decision), event_at: str(r.event_at) }))
        .sort((a, b) => a.input_no - b.input_no || a.piece_no - b.piece_no);
      // REQ-585 item 3, REQ-579: the final verdict per input comes only from the latest Accept step's result_json.
      const stepRows = (await read('__inspire_step', 'step_id, session_id, last_updated, stage_name, step_name, result_json')) || [];
      const stampOf = (v) => { const t = Date.parse(str(v)); return Number.isFinite(t) ? t : 0; };
      const acceptDocs = stepRows.filter((r) => str(r.stage_name) === 'Match Use Cases' && /(^|\s)accept$/i.test(str(r.step_name))).map((r) => {
        try { const doc = parseExactJson(r.result_json); return doc && typeof doc === 'object' && Array.isArray(doc.inputs) ? { doc, updated: stampOf(r.last_updated), at: stampOf(doc.event_at) } : null; } catch { return null; }
      }).filter(Boolean).sort((a, b) => a.updated - b.updated || a.at - b.at);
      const latestAccept = acceptDocs.length ? acceptDocs[acceptDocs.length - 1].doc : null;
      const accepted = latestAccept ? latestAccept.inputs.filter((i) => i && Number.isSafeInteger(Number(i.input_no))).map((i) => ({
        input_no: Number(i.input_no), verdict: str(i.verdict), confidence: Number(i.confidence) || 0,
        dropped: (Array.isArray(i.dropped_pieces) ? i.dropped_pieces : []).filter(Boolean).map((p) => ({ piece_no: Number(p.piece_no), requirement: str(p.requirement) })),
      })).sort((a, b) => a.input_no - b.input_no) : [];
      let state = 'running';
      const given = str((req.query || {}).run_id);
      if (inputs.every((u) => reports.some((r) => r.input_no === u.input_no))) state = 'done';
      else if (readRun) {
        // The Review tab asks without a run id: the session's own latest run (run plans) says whether it ended, so a failed run never reads 'running'.
        const own = given || str(((await read('__inspire_run_plans', 'job_run_id, updated_at')) || []).filter((r) => r.job_run_id != null).sort((x, y) => atOf({ event_at: y.updated_at }) - atOf({ event_at: x.updated_at }))[0]?.job_run_id);
        const got = own ? await readRun(req, own) : null;
        const life = str(got && got.data && got.data.state && got.data.state.life_cycle_state);
        const result = str(got && got.data && got.data.state && got.data.state.result_state);
        if (['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'].includes(life)) state = life === 'TERMINATED' && result === 'SUCCESS' ? 'done' : 'failed';
      }
      return res.json({ state, ...(given ? { run_id: given } : {}), inputs, reports, decisions, accepted });
    } catch (err) {
      return fail(res, err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500, str(err.message) || 'go/inspire could not read the match.');
    }
  });

  app.post('/api/inspire/match/decision', requireToken, async (req, res) => {
    try {
      const body = req.body || {};
      const at = where(body);
      if (at.error) return fail(res, 400, at.error);
      const session = sessionOf(body);
      if (session.error) return fail(res, 400, session.error);
      const inputNo = positiveInt(body.input_no);
      const pieceNo = positiveInt(body.piece_no);
      const decision = str(body.decision);
      if (!inputNo) return fail(res, 400, 'input_no must be a whole number from 1.');
      if (!pieceNo) return fail(res, 400, 'piece_no must be a whole number from 1.');
      if (!DECISIONS.includes(decision)) return fail(res, 400, `decision must be one of: ${DECISIONS.join(', ')}.`);
      const reportRows = sqlResultToObjects(await run(req, at.warehouse, `SELECT report_json, event_at FROM ${tableOf(at.db, '__inspire_match')} WHERE session_id = :session_id AND input_no = :input_no`, [
        { name: 'session_id', value: session.id, type: 'BIGINT' }, { name: 'input_no', value: String(inputNo), type: 'INT' }]));
      const latest = reportRows.sort((a, b) => atOf(b) - atOf(a))[0];
      let report = null;
      try { report = latest ? parseExactJson(latest.report_json) : null; } catch { report = null; }
      const problem = pieceDecisionProblem(report, pieceNo, decision);
      if (problem) return fail(res, 400, problem);
      const table = tableOf(at.db, '__inspire_match_decision');
      await run(req, at.warehouse, DECISION_DDL(table));
      await run(req, at.warehouse, `INSERT INTO ${table} (session_id, input_no, piece_no, decision, event_at) VALUES (:session_id, :input_no, :piece_no, :decision, current_timestamp())`, [
        { name: 'session_id', value: session.id, type: 'BIGINT' }, { name: 'input_no', value: String(inputNo), type: 'INT' },
        { name: 'piece_no', value: String(pieceNo), type: 'INT' }, { name: 'decision', value: decision, type: 'STRING' }]);
      return res.json({ ok: true });
    } catch (err) {
      return fail(res, err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500, str(err.message) || 'go/inspire could not save the choice.');
    }
  });

  app.post('/api/inspire/match/accept', requireToken, oneRun('match-accept', (req) => `match-accept:${str((req.body || {}).session_id)}`, async (req, res) => {
    try {
      const body = req.body || {};
      const at = where(body);
      if (at.error) return fail(res, 400, at.error);
      const session = sessionOf(body);
      if (session.error) return fail(res, 400, session.error);
      // REQ-579: Review sends no run params; the business name is the one the session was started with.
      const rows = body.params && str(body.params['00_business_name']) ? [] : sqlResultToObjects(await run(req, at.warehouse, `SELECT business_name FROM ${tableOf(at.db, '__inspire_session')} WHERE session_id = ${session.id} LIMIT 1`));
      const params = launchParams(body.params, at.db, session.id, 'accept', str(rows[0] && rows[0].business_name));
      const out = await launchRun(req, { params, notebook_path: body.notebook_path, cluster_id: body.cluster_id });
      return launched(res, out, session.id);
    } catch (err) {
      return fail(res, err.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 500, str(err.message) || 'go/inspire could not accept the match.');
    }
  }));
}

module.exports = { registerMatchRoutes };
