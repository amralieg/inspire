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

// REQ-189: the params of the discovery launch, under the notebook's numbered widget keys (the run reads 01_uc_metadata, never "tables").
export function discoveryParams({ business, db, tables, out }) {
  return { '00_business_name': business || 'Lifecycle check', '01_uc_metadata': tables.join(','), '02_inspire_database': db, '04_table_election': 'All Tables', '11_generation_path': out, '15_operation': 'Discover Use Cases' };
}

// REQ-189: a start route answers 202 { launch_pending } while the workspace is slow; asking again with the same body joins that launch (no second run). Returns the first answer that is not pending.
export async function launchRun(post, { sleep, tries = 40 } = {}) {
  let r;
  for (let i = 0; i < tries; i++) {
    r = await post();
    if (!(r.status === 202 && r.json && r.json.launch_pending)) return r;
    if (i < tries - 1) await sleep(Number(r.json.retry_after_ms) || 3000);
  }
  return r;
}

// REQ-189: the id of the first use case the discovery wrote (the walk builds that one; an id guessed in the walker does not exist in a fresh session).
export function firstUseCaseId(json) {
  const list = Array.isArray(json) ? json : (json && (json.usecases || json.use_cases)) || [];
  const uc = list[0] || {};
  return String(uc.id || uc.No || '');
}

// REQ-189: the OAuth token lives about an hour but a build walk runs for hours. walk_job.py rewrites WALK_TOKEN_FILE before it expires; every call reads the file.
export function walkToken(env, read) {
  if (env.WALK_TOKEN_FILE) { try { const t = String(read(env.WALK_TOKEN_FILE)).trim(); if (t) return t; } catch { /* file not readable: use the start token */ } }
  return env.WALK_TOKEN || '';
}

// REQ-189: the build's job runs, read from the implement/status body (runs.runs[].state). /implement/live lists only ACTIVE runs and carries no result,
// so reading it can never see SUCCESS. bad = a run FAILED/TIMEDOUT/CANCELED or the list is unreadable; seen = at least one run SUCCESS.
export function jobRunVerdict(body) {
  const r = body && body.runs;
  if (!r || r.ok === false) return { bad: true, seen: false, why: `runs unreadable: ${(r && r.error) || 'absent'}` };
  const states = (Array.isArray(r.runs) ? r.runs : []).map((x) => String(x.state || ''));
  return { bad: states.some((x) => /^(FAILED|TIMEDOUT|CANCELED|INTERNAL_ERROR)$/.test(x)), seen: states.includes('SUCCESS'), why: states.join(',') || 'no runs' };
}

// REQ-189: L06 asked the static App-look catalog (/implement/app-look, the shells a build can pick) whether the BUILT App serves the vibe feature; it never
// describes a build, so L06 failed on a good build. The built App lives at the walk App's URL with its own name: same workspace id and domain suffix.
export function builtAppUrl(walkAppUrl, appName) {
  const m = /^(https:\/\/)[^./]+?(-\d+)(\..+?)\/?$/.exec(String(walkAppUrl || ''));
  return m && appName ? `${m[1]}${appName}${m[2]}${m[3]}` : '';
}
export const scriptSrcs = (html) => [...String(html || '').matchAll(/<script[^>]+src="([^"]+)"/g)].map((x) => x[1]).slice(0, 8);
// featureServed: the word the vibe asked for appears in the page or in one of its scripts.
export function featureServed(texts, word) {
  return (texts || []).some((t) => String(t || '').includes(word));
}

// REQ-189: a failed build was reported as the first 300 chars of the status body (the spec JSON), hiding the cause. The cause is the
// "Status message:" line of /implement/diagnostics ({text}); keep that line (and the build/preview run ids), never the spec.
export function buildFailure(diag) {
  const t = String((diag && diag.text) || '');
  const pick = (k) => ((new RegExp(`^${k}: (.*)$`, 'm').exec(t) || [])[1] || '').trim();
  const out = ['Status message', 'Build run id', 'Preview run id'].map((k) => [k, pick(k)]).filter((x) => x[1]).map((x) => `${x[0]}: ${x[1]}`);
  return out.length ? out.join(' | ').slice(0, 900) : 'no diagnostics text';
}
