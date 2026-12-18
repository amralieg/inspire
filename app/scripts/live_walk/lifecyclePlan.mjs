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

// The notebook reads its widgets by name (00_business_name, 01_uc_metadata, 02_inspire_database, 11_generation_path, 15_operation):
// a param under any other name reaches it empty and discovery stops with "UC Metadata is required" (REQ-1394 walk run 994120895249712).
export function discoveryParams({ business, db, wh, tables, out }) {
  const p = { '00_business_name': business || 'Lifecycle check', '02_inspire_database': db, warehouse_id: wh, '15_operation': 'Discover Use Cases', '01_uc_metadata': tables.join(',') };
  if (out) p['11_generation_path'] = out;
  return p;
}

// POST /api/run answers 202 {launch_pending, retry_after_ms} while the workspace is slow; asking again with the same body joins that launch (REQ-793), so the walk asks again instead of failing on the first 202 (run 1011695150564467).
export async function postJoined(post, { tries = 100, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let r = await post();
  for (let i = 0; i < tries && r.status === 202 && r.json && r.json.launch_pending; i++) { await sleep(Number(r.json.retry_after_ms) || 3000); r = await post(); }
  return r;
}

// The use case the build step implements: the one asked for if the discovery session has it, else the session's first (ids are generated, never N01-U01 by default).
export function pickUseCaseId(list, asked = '') {
  const ids = (list || []).map((u) => String((u || {}).id || '')).filter(Boolean);
  return ids.includes(asked) ? asked : ids[0] || '';
}
