#!/usr/bin/env node
// rc.7 launch helper (lane K). Drives the rc.7 Inspire App through its own API routes, with the
// my-uae OAuth token. Nothing here touches the rc.6 App (inspire-kinds); the script refuses any URL on that host.
//
//   node launch_rc7.mjs discover --app <rc7 URL> --db <catalog.schema>        POST /api/run, the "walk-rc7" Discover run
//   node launch_rc7.mjs wait     --app <rc7 URL> --run <run_id>               poll GET /api/run/:id until the run ends
//   node launch_rc7.mjs usecases --app <rc7 URL> --db <catalog.schema> --session <sid>
//   node launch_rc7.mjs mvp      --app <rc7 URL> --db <catalog.schema> --session <sid> [--submit]
//
// mvp: each slot in specs/mvp_plan.json is matched to exactly one use case of the walk-rc7 session,
// then POST /api/inspire/implement/plan validates the spec. Only with --submit does it POST
// /api/inspire/implement/submit. Slots with "ready": false are skipped. Every response is saved under runs/rc7/.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HERE = new URL('.', import.meta.url).pathname;
const OUT = `${HERE}runs/rc7`;
const PROFILE = 'my-uae';
const WALK_SOURCES = [
  'samples.nyctaxi.trips',
  'inspire_kinds.airline_e2e_rc4.pax_profile',
  'amrali_semunity.inspire_t1_retail_bank.transactions',
  'inspire_kinds.walk_rc7.walk_multibrand_sales',
  'samples.bakehouse.sales_transactions',
  'samples.bakehouse.sales_franchises',
  'samples.bakehouse.sales_customers',
];
const WALK_OUTPUT_FOLDER = '/Workspace/Users/<AMR_EMAIL>/inspire_output';
const STRATEGY = {
  schema_version: 1,
  levels: ['Pillar', 'Goal', 'Objective', 'Priority'],
  priority_level: 'Priority',
  strategy: [{
    name: 'Grow sales across brands',
    children: [{
      name: 'Sell more per store',
      children: [{
        name: 'Lift weekly transactions',
        children: [{ name: 'Plan pickups by zone' }, { name: 'Match duplicate passenger profiles' }, { name: 'Track spend by currency' }],
      }],
    }],
  }],
  priorities: [],
  sponsors: [],
};
const TERMINAL = new Set(['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED']);

const [command, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));

function die(msg) {
  console.error(`REFUSED: ${msg}`);
  process.exit(2);
}

function appOrigin(url) {
  if (!url) die('--app <rc7 App URL> is required');
  const u = new URL(url);
  // rc.6 is the App named inspire-kinds. Its host is inspire-kinds-<id>..., and rc.7 is inspire-kinds-rc7-<id>...
  if (u.host.startsWith('inspire-kinds-') && !u.host.startsWith('inspire-kinds-rc7')) {
    die(`${u.host} is the rc.6 App (inspire-kinds). Use the rc.7 App URL only.`);
  }
  return u.origin;
}

async function token() {
  const { stdout } = await run('databricks', ['auth', 'token', '--profile', PROFILE], { maxBuffer: 1 << 20 });
  const t = JSON.parse(stdout).access_token;
  if (!t) die(`no access_token for profile ${PROFILE}`);
  return t;
}

async function api(origin, path, { method = 'GET', body } = {}) {
  const res = await fetch(`${origin}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text.slice(0, 600) }; }
  return { ok: res.ok, status: res.status, data };
}

function save(name, obj) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}`, JSON.stringify(obj, null, 2));
}

function newSessionId() {
  // Positive 63-bit int, the same shape the Launch page uses.
  return (BigInt(`0x${randomBytes(8).toString('hex')}`) & ((1n << 63n) - 1n)).toString();
}

async function defaultsFor(origin, db) {
  const d = await api(origin, '/api/defaults');
  if (!d.ok) die(`/api/defaults returned ${d.status}`);
  if (db && d.data.inspireDatabase !== db) die(`App inspireDatabase is ${d.data.inspireDatabase}, not ${db}. Check the App before running.`);
  if (!d.data.warehouseId || !d.data.notebookPath) die('App defaults have no warehouse or notebook path');
  return d.data;
}

function discoverParams(sid, db) {
  return {
    '00_business_name': 'walk-rc7',
    '01_uc_metadata': WALK_SOURCES.join(','),
    '02_inspire_database': db,
    '03_discovery_type': 'AI Enhanced Discovery',
    '04_table_election': 'All Tables',
    '05_use_cases_quality': 'Good',
    '06_business_domains': '',
    '07_business_priorities': 'Increase Revenue',
    '08_generation_instructions': 'rc.7 live walk. Use only the listed sources. Keep each use case tied to one of them.',
    '09_generation_options': 'PDF Catalog',
    '10_strategic_context': JSON.stringify(STRATEGY),
    '11_generation_path': WALK_OUTPUT_FOLDER,
    '12_documents_languages': 'English',
    '14_session_id': sid,
    '15_operation': 'Discover Use Cases',
  };
}

async function waitRun(origin, runId) {
  for (;;) {
    const r = await api(origin, `/api/run/${runId}`);
    if (!r.ok) throw new Error(`run ${runId} read failed ${r.status}: ${JSON.stringify(r.data).slice(0, 300)}`);
    const { life_cycle_state: life, result_state: result } = r.data;
    console.log(JSON.stringify({ at: new Date().toISOString(), run_id: runId, life_cycle_state: life, result_state: result }));
    if (TERMINAL.has(life)) return r.data;
    await new Promise((resolve) => setTimeout(resolve, 30000));
  }
}

function useCasesOf(data) {
  const list = Array.isArray(data) ? data : (data.use_cases || data.usecases || data.items || []);
  return list.map((u) => ({ id: u.use_case_id || u.id, name: u.use_case || u.use_case_name || u.name || '' }));
}

async function listUseCases(origin, db, warehouse, sid) {
  const q = new URLSearchParams({ inspire_database: db, warehouse_id: warehouse, session_id: sid });
  const r = await api(origin, `/api/inspire/usecases?${q}`);
  if (!r.ok) throw new Error(`usecases ${r.status}: ${JSON.stringify(r.data).slice(0, 300)}`);
  return useCasesOf(r.data);
}

const origin = command === undefined ? '' : appOrigin(args.app);

if (command === 'discover') {
  const db = args.db;
  if (!db) die('--db <catalog.schema> is required (the rc.7 Inspire database)');
  const d = await defaultsFor(origin, db);
  const sid = args.session || newSessionId();
  // rc.8 options: --name <business name>, --nodocs (no document formats), --default-output (no 11_generation_path, the App default).
  const params = discoverParams(sid, db);
  if (args.name) params['00_business_name'] = String(args.name);
  if (args.nodocs) params['09_generation_options'] = '';
  if (args['default-output']) delete params['11_generation_path'];
  const r = await api(origin, '/api/run', {
    method: 'POST',
    body: { notebook_path: d.notebookPath, warehouse_id: d.warehouseId, params },
  });
  console.log(JSON.stringify({ launched_at: new Date().toISOString(), options: { nodocs: Boolean(args.nodocs), defaultOutput: Boolean(args['default-output']), name: params['00_business_name'] } }));
  save(args.name ? `discover_${args.name}.json` : 'discover.json', { session_id: sid, status: r.status, response: r.data, at: new Date().toISOString() });
  if (!r.ok) die(`POST /api/run ${r.status}: ${JSON.stringify(r.data).slice(0, 600)}`);
  console.log(JSON.stringify({ session_id: sid, run_id: r.data.run_id, warnings: r.data.warnings || [] }));
} else if (command === 'wait') {
  if (!args.run) die('--run <run_id> is required');
  const final = await waitRun(origin, args.run);
  save('discover_final.json', final);
  console.log(JSON.stringify({ run_id: args.run, life_cycle_state: final.life_cycle_state, result_state: final.result_state, state_message: final.state_message }));
} else if (command === 'usecases') {
  if (!args.db || !args.session) die('--db and --session are required');
  const d = await defaultsFor(origin, args.db);
  const list = await listUseCases(origin, args.db, d.warehouseId, args.session);
  save('usecases.json', list);
  for (const u of list) console.log(`${u.id}\t${u.name}`);
  console.log(`${list.length} use case(s)`);
} else if (command === 'mvp') {
  if (!args.db || !args.session) die('--db and --session are required');
  const d = await defaultsFor(origin, args.db);
  const plan = JSON.parse(readFileSync(`${HERE}specs/mvp_plan.json`, 'utf8'));
  const list = await listUseCases(origin, args.db, d.warehouseId, args.session);
  const results = {};
  for (const [slot, cfg] of Object.entries(plan)) {
    if (cfg.ready === false) { results[slot] = { status: 'SKIPPED', reason: cfg.reason }; continue; }
    const hits = cfg.use_case_id ? list.filter((u) => u.id === cfg.use_case_id) : list.filter((u) => new RegExp(cfg.match, 'i').test(u.name));
    if (hits.length !== 1) { results[slot] = { status: 'NO-MATCH', matches: hits.map((h) => h.name) }; continue; }
    const spec = { use_case_id: hits[0].id, use_case_name: hits[0].name, ...cfg.spec };
    const body = { inspire_database: args.db, warehouse_id: d.warehouseId, session_id: args.session, notebook_path: d.notebookPath, spec };
    const check = await api(origin, '/api/inspire/implement/plan', { method: 'POST', body });
    if (!check.ok) { results[slot] = { status: 'PLAN-REFUSED', use_case: hits[0].name, error: check.data.error || check.data }; continue; }
    if (!args.submit) { results[slot] = { status: 'PLANNED', use_case: hits[0].name, warnings: check.data.warnings || [] }; continue; }
    const sub = await api(origin, '/api/inspire/implement/submit', { method: 'POST', body });
    results[slot] = sub.ok
      ? { status: 'SUBMITTED', use_case: hits[0].name, response: sub.data }
      : { status: 'SUBMIT-REFUSED', use_case: hits[0].name, error: sub.data.error || sub.data };
    save(`submit_${slot}.json`, sub.data);
  }
  save(`mvp_${args.submit ? 'submit' : 'plan'}.json`, results);
  console.log(JSON.stringify(results, null, 2));
} else {
  console.log('usage: launch_rc7.mjs discover|wait|usecases|mvp --app <rc7 URL> --db <catalog.schema> [--session SID] [--run RUN_ID] [--submit]');
  process.exit(command ? 2 : 0);
}
