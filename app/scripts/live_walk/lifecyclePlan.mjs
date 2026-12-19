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

// REQ-080: the body L02 posts to /api/run. The server passes `params` to the notebook as widget keys (inspireJobParams.js), so the table list
// must sit under 01_uc_metadata, the database under 02_inspire_database and the operation under 15_operation; the warehouse and database
// also ride at the top level, where requestedInspireDb reads them. Plain names (catalogs, tables, operation_mode) reach no widget and the
// notebook fails "UC Metadata is required when discovering use cases".
export function discoveryBody({ business, tables, database, warehouse, out }) {
  return {
    inspire_database: database, warehouse_id: warehouse,
    params: { '00_business_name': business || 'Lifecycle check', '01_uc_metadata': tables.join(','), '02_inspire_database': database, '15_operation': 'Discover Use Cases', '11_generation_path': out },
  };
}

// REQ-080: /api/run answers 202 {state:'starting', launch_id} when the workspace is slow; GET /api/run/launch/:id resolves to the same status and body the start would have had.
export async function followLaunch(first, get, sleep, tries = 40) {
  let r = first;
  for (let i = 0; r.status === 202 && i < tries; i++) {
    const id = r.json.launch_id || r.json.pending_id;
    if (!id) break;
    await sleep(3000);
    r = await get(`/api/run/launch/${id}`);
  }
  if (r.status === 202) throw new Error(`launch still starting after ${tries} checks: ${r.text || JSON.stringify(r.json).slice(0, 200)}`);
  return r;
}

// REQ-080: the use case id the build steps use. An id the caller named (--uc) wins; otherwise the first use case the discovery session really holds
// (its row id), because a fixed default such as N01-U01 is not an id every session has ("No use case ... in this session").
export function pickUseCaseId(rows, named = '') {
  if (named) return String(named);
  const first = (Array.isArray(rows) ? rows : []).find((r) => r && r.id);
  return first ? String(first.id) : '';
}

// REQ-080: the install schema is shared by every walk on a profile, so the newest session is not always this walk's. It is the one whose scope names every walked table.
export function sessionInScope(row, tables) {
  const text = JSON.stringify(row || {});
  const want = (Array.isArray(tables) ? tables : []).filter(Boolean);
  return want.length > 0 && want.every((t) => text.includes(t));
}
