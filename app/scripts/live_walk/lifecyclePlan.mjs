import { alertRecipient } from './mvpChecks.mjs';
// REQ-800: the scripted live lifecycle lane, as data. One ordered plan of steps; each step names what it asserts. Pure (no browser, no network),
// so a node test can prove a plan with a missing step is caught and the runner records the first red step with the rest BLOCKED.
export const STEPS = [
  { id: 'L01-install', title: 'Installed build serves: health 200, setup wizard skipped, served asset hash equals the build', asserts: ['health', 'wizardSkipped', 'assetHash'] },
  { id: 'L02-discovery', title: 'One discovery run launches and finishes SUCCESS', asserts: ['runLaunched', 'runSuccess'] },
  { id: 'L03-goals', title: 'The discovery run met its goals: the session finished with use cases', asserts: ['sessionFinished', 'useCasesFound'] },
  { id: 'L03a-docs', title: 'Documents: a file saves into the run\'s Documents folder', asserts: ['docsSaved'] },
  { id: 'L04-build', title: 'Implement one use case: the build version is built and its jobs succeed', asserts: ['buildBuilt', 'jobsSucceeded'] },
  { id: 'L05-vibe', title: 'A vibe change adds a feature and a UI element: a new version builds and its jobs succeed', asserts: ['versionAdvanced', 'jobsSucceeded', 'featureAsked'] },
  { id: 'L06-app-works', title: 'After the vibe change the App still works: health 200, the new feature is served, the UI opens with no console error', asserts: ['health', 'featureServed', 'uiOpens'] },
  { id: 'L06a-genie', title: 'Genie in the App: the Genie space is built for the use case and the App links to it', asserts: ['genieBuilt', 'jobsSucceeded'] },
  { id: 'L06b-value', title: 'Value generated: the value estimate of the use case comes back with a positive yearly amount', asserts: ['valueGenerated'] },
  { id: 'L06c-chain', title: 'Dashboard and alert: the use case is rebuilt with both and its jobs succeed', asserts: ['dashboardBuilt', 'alertAsked', 'jobsSucceeded'] },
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
/** REQ-1479 (D-33): opts.cleanup deletes the App the walk created when the uninstall step did not pass (an earlier red step leaves it BLOCKED); the outcome is on the uninstall row. */
export async function runPlan(steps, handlers, ctx = {}, opts = {}) {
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
  const un = rows.find((r) => r.id === 'L07-uninstall');
  if (un && un.rag !== 'PASS' && ctx.appSubmitted && opts.cleanup) {
    try { await opts.cleanup(ctx); un.cleanup = 'deleted'; } catch (e) { un.cleanup = `failed: ${String(e.message).split('\n')[0].slice(0, 300)}`; }
  }
  return rows;
}

/** The /api/run params of the discovery launch, keyed by the agent's own widget names (01_uc_metadata is required; an unknown key is dropped by the agent). */
/** The POST /api/run body, as the frontend sends it: params plus warehouse_id (without it the App reads the metadata snapshot on its default warehouse, which the person may not be able to use). */
export function launchBody({ warehouse, ...rest }) {
  return { params: discoveryParams(rest), warehouse_id: warehouse };
}

export function discoveryParams({ business, db, tables, out }) {
  return { '00_business_name': business || 'Lifecycle check', '01_uc_metadata': tables.join(','), '02_inspire_database': db, '15_operation': 'Discover Use Cases', '11_generation_path': out };
}

/** POST /api/run answers 202 { state: 'starting', launch_id } while the workspace is slow; follow GET /api/run/launch/:id until it holds the run (mirrors frontend/src/lib/launchPoll.js). send(path) returns { status, ok, json, text }. */
export async function followLaunch(first, send, { pollMs = 2000, maxMs = 600000 } = {}) {
  const t0 = Date.now();
  let r = first;
  while (r && r.json && r.json.state === 'starting' && r.json.launch_id && Date.now() - t0 < maxMs) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    r = await send(`/api/run/launch/${encodeURIComponent(r.json.launch_id)}`);
  }
  return r;
}

/** The App log lines that name why a launch could not write its metadata snapshot (the 502 hides the cause): the last few "metadata snapshot:" warnings. */
export function snapshotLogLines(text, max = 5) {
  return String(text || '').split('\n').filter((l) => /metadata snapshot:/.test(l)).slice(-max).map((l) => l.trim().slice(0, 300));
}

/** The id of the first use case the discovered session holds (GET /api/inspire/usecases rows carry it as `id`); '' when there is none. Ids are not always N01-U01, so a build step must use the session's own. */
export function firstUseCaseId(json) {
  const list = Array.isArray(json) ? json : (json && (json.usecases || json.use_cases)) || [];
  const u = list[0] || {};
  return String(u.id || u.use_case_id || '');
}

/** Every use case id the discovered session holds, in order. */
export function useCaseIds(json) {
  const list = Array.isArray(json) ? json : (json && (json.usecases || json.use_cases)) || [];
  return list.map((u) => String((u && (u.id || u.use_case_id)) || '')).filter(Boolean);
}

/** True when a submit was turned away by the one-build-at-a-time 409 "spec vN is still <active>". This walk sends one first submit per use case, so a use case that answers it
 *  already holds a version another walker queued on the shared Inspire database (SEC-07: every caller of an App uses the App's own database, so walkers see each other's
 *  sessions); the walk builds on the session's next use case instead of waiting on a build that is not its own. */
export function takenByAnotherBuild(r) {
  const msg = String((r && r.json && r.json.error) || (r && r.text) || '');
  return !!r && r.status === 409 && /spec v\d+ is still (queued|filling|previewing|building_outputs|checking)\b/.test(msg);
}

/** Submit the first build on the first use case no other walker holds. submit(id) returns { status, ok, json, text }; returns { id, r } for the use case built, or { id: '', r } with the last refusal. */
export async function submitOnFreeUseCase(ids, submit) {
  let last = { status: 0, ok: false, json: {}, text: 'no use case id' };
  for (const id of ids) {
    last = await submit(id);
    if (last.ok || !takenByAnotherBuild(last)) return { id: last.ok ? id : '', r: last, tried: id };
  }
  return { id: '', r: last, tried: '' };
}

/** The discovery session this walk started: the shared Inspire database lists every walker's sessions, so match the unique business name the walk sent, never the first row. */
export function ownSession(list, business) {
  return (Array.isArray(list) ? list : []).find((s) => s && String(s.business_name || '') === String(business)) || null;
}

/** A session is finished when it reports 100%, or a terminal status (done, complete, finished, failed). 'ready' is not terminal: the notebook writes it on every progress flush (REQ-1469). */
export function sessionFinished(se) {
  return Number((se || {}).completed_percent) >= 100 || /^(done|complete|completed|finished|failed)$/i.test(String((se || {}).processing_status || ''));
}

// REQ-515: a build wait that times out names the last status body it saw, so a red L04 says what status it sat in instead of "timed out".
export function timeoutDetail(what, last) {
  return `timed out waiting for ${what}; last status: ${last == null ? 'none read' : JSON.stringify(last).slice(0, 300)}`;
}

// REQ-515: a 401/403 on a poll is a lost sign-in, never "still building"; name it at once instead of polling an empty body for the whole wait.
export function authLost(r) {
  return r && (r.status === 401 || r.status === 403) ? `walk token refused (${r.status}) ${String(r.text || '').slice(0, 120)}` : '';
}
export const vibeInPlace = (spec, built) => (built && spec.vibes ? { ...spec, vibe_previous: 'remove' } : spec);
export const UNINSTALL_ALL = { app: 'delete', dashboard: 'delete', genie_space: 'delete', alert: 'delete' };
export const uninstallSpec = (spec) => { const { vibes, vibe_previous, ...rest } = spec; return { ...rest, removed_outputs: UNINSTALL_ALL, uninstall: true }; };
export const valueAnswers = () => ({ drivers: { cost_cut: { spend_per_year: 500000, cut_pct: 10 } }, currency: 'USD', attribution_pct: 100 });
// REQ-189: the built App serves the vibe when the status body's app_status shows it running, its deployment succeeded, and it is the vibe's version (the vibe text itself is checked in L05 on the built spec).
export function appServedVerdict(statusBody, version) {
  const a = (statusBody || {}).app_status;
  if (!a) return ['the status body has no app_status'];
  if (a.ok === false) return [`the built App is unreadable: ${a.error || ''}`];
  const f = [];
  if (a.app_state !== 'RUNNING') f.push(`App state ${a.app_state || 'unknown'}, not RUNNING`);
  if (a.deployment_state !== 'SUCCEEDED') f.push(`deployment ${a.deployment_state || 'unknown'}, not SUCCEEDED`);
  if (Number(a.spec_version) !== Number(version)) f.push(`the App serves version ${a.spec_version}, not the vibe's ${version}`);
  return f;
}
/** REQ-189: the reason a build failed, from the status body's own messages (status_message, error, run state_message) and never its spec_json. */
export function buildFailureDetail(body) {
  const found = [];
  const walk = (v, key) => {
    if (!v || typeof v !== 'object' || key === 'spec_json') return;
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === 'string' && x && /^(status_message|error|state_message|message|reason)$/.test(k)) found.push(`${k}: ${x.slice(0, 300)}`);
      else walk(x, k);
    }
  };
  walk(body || {}, '');
  const st = String((body || {}).status || ((body || {}).latest || {}).status || '');
  return found.length ? [...new Set(found)].slice(0, 6).join(' | ') : `no failure message in the status body (status ${st || 'unknown'})`;
}

export function buildCancelled(body) {
  const b = body || {}, latest = b.latest || {};
  const states = [b.status, b.state, latest.status, ...[b.run, b.state, latest.state].map((x) => x && x.result_state)];
  const said = [b.status_message, b.state_message, latest.status_message, (b.state || {}).state_message];
  return states.some((x) => /^cancel+ed$/i.test(String(x || ''))) || said.some((x) => /cancel+ed/i.test(String(x || '')));
}

/** REQ-445: the Genie step passes only when the use case's live build has a Genie space (the usecase-assets flags). */
export function genieVerdict(assets, ucId) {
  const flags = assets?.use_cases?.[ucId];
  return flags?.genie === true ? [] : [`no Genie space on the built use case ${ucId}`];
}

/** REQ-445: the value step passes only when the estimate carries a finite positive yearly total. */
export function valueVerdict(body) {
  const amount = Number(body?.yearly?.total?.amount);
  return Number.isFinite(amount) && amount > 0 ? [] : [`no yearly value came back (${body?.yearly?.total?.amount ?? 'none'})`];
}

export function docsVerdict(res) {
  return res && res.ok ? [] : [`documents save ${res ? res.status : 'unreachable'}`];
}

export const walkAlertEmail = (flag, env, me) => [flag, env, me].find((v) => typeof v === 'string' && alertRecipient(v) === v) || '';
export const chainOutputs = (email) => ({ dashboard: true, genie_space: true, alert: true, alert_recipients: [alertRecipient(email)] });

export function dashboardVerdict(assets, ucId) {
  const flags = assets?.use_cases?.[ucId];
  return flags?.dashboard === true ? [] : [`no dashboard on the built use case ${ucId}`];
}

const CHAIN = [
  ['discover', ['L02-discovery', 'L03-goals']], ['docs', ['L03a-docs']], ['build MVP', ['L04-build']], ['run MVP', ['L04-build', 'L05-vibe']],
  ['value', ['L06b-value']], ['App', ['L06-app-works']], ['Genie', ['L06a-genie']], ['dashboard and alert', ['L06c-chain']],
];

/** REQ-E2E-01: the whole chain Discover, value, docs, Build MVP, run MVP, App, Genie, dashboard, alert is green only when every stage's steps passed. */
export function chainVerdict(rows) {
  const rag = Object.fromEntries((rows || []).map((r) => [r.id, r.rag]));
  return CHAIN.filter(([, ids]) => ids.some((id) => rag[id] !== 'PASS')).map(([name]) => name);
}

export const TABLES_STEP = { id: 'L00-tables', title: 'The installer user sees tables: the install lists at least one table', asserts: ['tablesListed'] };

export function tablesPath(tables, warehouse) {
  const [catalog, schema] = String((tables || [])[0] || '').split('.');
  return catalog && schema ? `/api/tables/${encodeURIComponent(catalog)}/${encodeURIComponent(schema)}?warehouse_id=${encodeURIComponent(warehouse || '')}` : '';
}

export function tablesVerdict(json) {
  const list = Array.isArray(json) ? json : Array.isArray(json?.tables) ? json.tables : [];
  return list.length ? { rag: 'PASS', failures: [], detail: `${list.length} tables listed` } : { rag: 'FAIL', failures: ['the installer user sees no tables'], detail: '0 tables listed' };
}

export function finalCutVerdict(rows, extra = []) {
  const all = [...extra, ...rows];
  const failures = [];
  for (const id of REQUIRED) if (!rows.some((r) => r.id === id)) failures.push(`${id} did not run`);
  for (const r of all) if (r.rag !== 'PASS') failures.push(`${r.id} is ${r.rag}`);
  return { id: 'L09-final-cut', title: 'Final cut: every journey step from tables to uninstall passed', rag: failures.length ? 'FAIL' : 'PASS', failures };
}

export const APP_UNINSTALL_STEP = { id: 'L08-uninstall-app', title: 'Full-app uninstall: after Uninstall All no use case of the session is built and none shares an App', asserts: ['appGone'] };

export function appUninstallVerdict(plan) {
  const failures = [
    ...((plan && plan.items) || []).filter((i) => i.built).map((i) => `${i.use_case_id} is still built`),
    ...((plan && plan.shared) || []).map((h) => `${h.use_case_id} still shares an App`),
    ...(plan ? [] : ['no uninstall plan came back']),
  ];
  return { ...APP_UNINSTALL_STEP, rag: failures.length ? 'FAIL' : 'PASS', failures, detail: `${((plan && plan.items) || []).length} use cases checked` };
}
