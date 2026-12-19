import { readFileSync } from 'node:fs';
// REQ-800: the scripted live lifecycle lane, as data. One ordered plan of steps; each step names what it asserts. Pure (no browser, no network),
// so a node test can prove a plan with a missing step is caught and the runner records the first red step with the rest BLOCKED.
export const STEPS = [
  { id: 'L01-install', title: 'Installed build serves: health 200, setup wizard skipped, served asset hash equals the build', asserts: ['health', 'wizardSkipped', 'assetHash'] },
  { id: 'L02-discovery', title: 'One discovery run launches and finishes SUCCESS', asserts: ['runLaunched', 'runSuccess'] },
  { id: 'L03-goals', title: 'The discovery run met its goals: the session finished with use cases', asserts: ['sessionFinished', 'useCasesFound'] },
  { id: 'L04-build', title: 'Implement one use case: the build version is built and its jobs succeed', asserts: ['buildBuilt', 'jobsSucceeded'] },
  { id: 'L05-vibe', title: 'A vibe change adds a feature and a UI element: a new version builds and its jobs succeed', asserts: ['versionAdvanced', 'jobsSucceeded', 'featureAsked'] },
  { id: 'L06-app-works', title: 'After the vibe change the App still works: health 200, the new feature is served, the UI opens with no console error', asserts: ['health', 'featureServed', 'uiOpens'] },
  { id: 'L07-uninstall', title: 'Uninstall leaves nothing: no App, job, dashboard, Genie space or notebook of the use case', asserts: ['assetsGone'] },
];
export const REQUIRED = STEPS.map((s) => s.id);

// Problems in a plan: a required step missing, an unknown or duplicate step, a step that asserts nothing, steps out of order. [] means complete.
export function planProblems(steps = STEPS) {
  const out = [];
  const ids = steps.map((s) => s.id);
  for (const id of REQUIRED) if (!ids.includes(id)) out.push(`missing step ${id}`);
  for (const id of ids) if (!REQUIRED.includes(id)) out.push(`unknown step ${id}`);
  for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) out.push(`duplicate step ${id}`);
  for (const s of steps) if (!Array.isArray(s.asserts) || !s.asserts.length) out.push(`step ${s.id} asserts nothing`);
  const known = ids.filter((id) => REQUIRED.includes(id));
  if (known.some((id, i) => REQUIRED.indexOf(id) < (known[i - 1] ? REQUIRED.indexOf(known[i - 1]) : -1))) out.push('steps out of order');
  return out;
}

// Run the plan: handlers[id](ctx) returns { ok, failures[], detail }. A throw or a missing handler is a FAIL; once a step is red every later step is BLOCKED
// (a vibe change on a failed build proves nothing). Refuses to run an incomplete plan.
export async function runPlan(steps, handlers, ctx = {}) {
  const bad = planProblems(steps);
  if (bad.length) throw new Error(`lifecycle plan incomplete: ${bad.join('; ')}`);
  const rows = [];
  let stop = '';
  for (const s of steps) {
    if (stop) { rows.push({ id: s.id, title: s.title, rag: 'BLOCKED', cause: `earlier step ${stop} failed`, failures: [] }); continue; }
    let r;
    try { r = handlers[s.id] ? await handlers[s.id](ctx) : { failures: [`no handler for ${s.id}`] }; } catch (e) { r = { failures: [`threw: ${String(e.message).split('\n')[0].slice(0, 300)}`] }; }
    const failures = r.failures || [];
    const asserted = new Set(r.asserted || []);
    for (const k of s.asserts) if (!asserted.has(k) && !failures.length) failures.push(`assertion ${k} was not checked`);
    rows.push({ id: s.id, title: s.title, rag: failures.length ? 'FAIL' : 'PASS', failures, detail: r.detail || '' });
    if (failures.length) stop = s.id;
  }
  return rows;
}

// REQ-1151: /api/run takes the notebook's own widget keys; any other key is dropped, so discovery then fails with "UC Metadata is required".
export function discoveryParams({ business, database, tables, out }) {
  return { '15_operation': 'Discover Use Cases', '00_business_name': business || 'Lifecycle check', '01_uc_metadata': tables.join(','), '02_inspire_database': database, '11_generation_path': out };
}

// REQ-1151: a start that waits on the workspace answers 202 { state:'starting', launch_id }; GET /api/run/launch/:id then answers 202 until it holds the status and body the start would have had.
// The walk follows it (never records the 202 as a failure). `get(path)` returns { status, ok, json, text }.
export async function followLaunch(first, get, { sleep = (ms) => new Promise((r) => setTimeout(r, ms)), maxMs = 300000, stepMs = 3000 } = {}) {
  let r = first; const t0 = Date.now();
  while (r.status === 202 && r.json && (r.json.launch_id || r.json.pending_id)) {
    if (Date.now() - t0 > maxMs) return r;
    await sleep(stepMs);
    r = await get(`/api/run/launch/${r.json.launch_id || r.json.pending_id}`);
  }
  return r;
}

// REQ-1151: a use case id is whatever discovery produced for this session ("N01-U01" exists only by luck), so the walk takes the id of the first listed row unless --uc names one.
export function pickUseCaseId(rows, wanted = '') {
  const ids = (Array.isArray(rows) ? rows : []).map((r) => String((r && (r.id || r.use_case_id)) || '')).filter(Boolean);
  return wanted && ids.includes(wanted) ? wanted : ids[0] || '';
}

// REQ-1151: each build creates its own App service principal, which needs SELECT on the fixture table before go/inspire can publish the App, so a walk may reuse an App
// name (--mvp-app) whose principal was granted. Without it the name is fresh per walk.
export function mvpAppName(wanted = '', now = Date.now()) {
  return String(wanted || '').trim() || `lifecycle-${now.toString(36)}`;
}

// REQ-1151: the job runs of a build are in the implement/status body as runs.runs[].state (SUCCESS, FAILED, ...), not in implement/live (which lists only active runs under assets.job).
// Reading live.runs always gave [] so L04 could never pass. bad = a run ended red or the list is unreadable; seen = a run reports SUCCESS.
export function gradeJobRuns(body) {
  const r = (body && body.runs) || null;
  if (!r || r.ok === false) return { bad: true, seen: false, why: `job runs unreadable: ${(r && r.error) || 'no runs in the status body'}` };
  const states = (Array.isArray(r.runs) ? r.runs : []).map((x) => String((x && x.state) || '').toUpperCase());
  const red = states.filter((x) => /^(FAILED|TIMEDOUT|CANCELED|INTERNAL_ERROR)$/.test(x));
  return { bad: red.length > 0, seen: states.includes('SUCCESS'), why: red.length ? `job runs ${red.join(',')}` : `${states.length} job runs, none SUCCESS` };
}

// REQ-1151: a build wait that times out says what it last saw (HTTP status, build status, spec version, first 200 chars of the status message), so a timeout is never a blank.
export function describeBuildStatus(r) {
  if (!r) return 'no status read';
  const l = (r.body && r.body.latest) || {};
  const why = [l.status_message, l.error, l.error_message, r.body && r.body.error, r.body && r.body.message].filter(Boolean).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 200)).join(' | ');
  return `http ${r.r ? r.r.status : '?'} status "${r.st || ''}" version ${r.ver || 0} ${why}`.trim();
}

// REQ-1151: the inspire database is shared by every walk on the workspace, so the newest listed session may be another walk's. The session of this walk is the one whose
// generation_path is this walk's own results folder; no match means discovery has not recorded it yet.
export function pickWalkSession(sessions, out) {
  const want = String(out || '').trim();
  if (!want) return '';
  const mine = (Array.isArray(sessions) ? sessions : []).find((s) => s && String(s.generation_path || '').trim() === want);
  return mine ? String(mine.session_id || '') : '';
}

// REQ-1151: the walk SP token is an OAuth token that lapses after about an hour, while a build wait lasts up to 90 min (run 670454642293786 read 401 for the last half hour).
// walk_job.py re-mints it into WALK_TOKEN_FILE; every request reads the current value, falling back to the token minted at job start.
export function currentToken(env = process.env) {
  if (env.WALK_TOKEN_FILE) { try { const t = readFileSync(env.WALK_TOKEN_FILE, 'utf8').trim(); if (t) return t; } catch { /* file not there: use the start token */ } }
  return env.WALK_TOKEN || '';
}
