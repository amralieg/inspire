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

// REQ-189: the discovery launch body, keyed by the notebook's own widget names (inspire_lib.py: 00_business_name, 01_uc_metadata, 02_inspire_database, 11_generation_path, 15_operation).
// Plain names (tables, catalogs, inspire_database) reach no widget: the notebook then fails "UC Metadata is required when discovering use cases".
export function discoveryParams({ business, database, tables, out }) {
  return { '00_business_name': business || 'Lifecycle check', '01_uc_metadata': tables.join(','), '02_inspire_database': database, '15_operation': 'Discover Use Cases', '11_generation_path': out };
}

// The id of the first use case a discovery session produced (the walk must build one the session has, never a guessed id).
export function firstUseCaseId(list = []) {
  const u = (list || [])[0] || {};
  return String(u.id ?? u.use_case_id ?? u.usecase_id ?? u.No ?? u.no ?? '');
}

// REQ-189: the session this walk's discovery made is the newest one (ids are time-ordered); the list order is never relied on, since earlier walks leave sessions in the same database.
export function newestSessionId(list = []) {
  let best = '';
  for (const x of list || []) {
    const id = String((x || {}).session_id ?? '');
    // The first 13 digits are the creation time in ms; the tail varies in length, so whole ids do not compare as numbers.
    const key = (v) => v.slice(0, 13) + '|' + v.slice(13).padStart(8, '0');
    if (/^\d{13,}$/.test(id) && (!best || key(id) > key(best))) best = id;
  }
  return best;
}

// REQ-189: what L04 does with the use case's build state. Discovery itself starts the first build (v1), so a walk that submits at once meets
// 409 "spec v1 is still filling". An active build is waited for, a built one is walked on, only no build at all is submitted.
export const ACTIVE_BUILD = ['queued', 'filling', 'previewing', 'building_outputs', 'checking'];
export function firstBuildAction(status = '', version = 0) {
  const s = String(status || '').toLowerCase();
  if (ACTIVE_BUILD.includes(s)) return 'wait';
  if ((s === 'ready' || s === 'ready_with_warnings') && Number(version) >= 1) return 'built';
  return 'submit';
}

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
