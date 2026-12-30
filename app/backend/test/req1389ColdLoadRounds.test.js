// REQ-1389 (High): the cold load of Review (sessions, run-figures) answered in 3 to 4 s because its workspace calls waited on each other and
// the App ACL was read several times per request. Row-named proof on the real run-figures route, counted in calls and rounds (depthTrace).
// must-keep: the route as built reads the ACL once and reads figures and previews side by side.
// must-fail (planted): the same route with the old behaviour injected at the workspace boundary (previews wait for figures; the ACL read repeated)
// is caught by the same assertions. The 3000 ms bar itself is walked live on an installed build.
require('./c128b1ColdRouteDepth.test.js');
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeTrace } = require('./support/depthTrace');
const S = require('./support/serverApp');

test.after(() => S.stopServer());
const Q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
const isFigures = (opts) => typeof opts?.body === 'string' && JSON.parse(opts.body).statement?.includes('usecase_count');
const isPreviews = (opts) => typeof opts?.body === 'string' && JSON.parse(opts.body).statement?.includes('name_with_technique, rn');

// mutant: 'none' (the route as built), 'serial' (previews start after figures answered), 'acl' (the ACL identity read twice, one after the other)
async function runFigures(mutant) {
  S.reset({ notebookPresent: true, runStates: { 801: 'RUNNING' } });
  await S.startServer();
  await S.request('GET', `/api/inspire/sessions?${Q}`, { person: 'warm@example.com' });
  const trace = makeTrace();
  const original = global.fetch;
  const traced = trace.wrap((url, opts) => original(url, opts), 'fetch', 0);
  trace.labelOf = (url, opts) => `${String(url).replace(/^https?:\/\/[^/]+/, '')} ${typeof opts?.body === 'string' ? (JSON.parse(opts.body).statement || '') : ''}`;
  let figuresDone;
  const figuresAnswered = new Promise((done) => { figuresDone = done; });
  global.fetch = async (url, opts) => {
    if (mutant === 'serial' && isPreviews(opts)) await figuresAnswered;
    if (mutant === 'acl' && /scim\/v2\/Me/.test(String(url))) await traced(url, opts);
    try {
      return await traced(url, opts);
    } finally {
      if (isFigures(opts)) figuresDone();
    }
  };
  try {
    const got = await S.request('GET', `/api/inspire/run-figures?${Q}&session_id=42`, { person: 'reader@example.com' });
    return { got, trace };
  } finally {
    global.fetch = original;
  }
}

// the row's criteria, one function so the planted cases and the kept case judge by the same rule
function verdict({ got, trace }) {
  const count = (re) => trace.log.filter((e) => re.test(e.label)).length;
  const [figures, previews] = ['usecase_count', 'name_with_technique, rn'].map((needle) => trace.log.find((e) => e.label.includes(needle)));
  const problems = [];
  if (got.status !== 200) problems.push(`status ${got.status}`);
  if (count(/scim\/v2\/Me/) !== 1) problems.push(`identity read ${count(/scim\/v2\/Me/)} times`);
  if (count(/permissions\/apps/) !== 1) problems.push(`app ACL read ${count(/permissions\/apps/)} times`);
  if (figures.depth !== previews.depth) problems.push('previews wait for figures');
  if (trace.depth() > 5 || trace.calls() > 7) problems.push(`rounds ${trace.depth()}, calls ${trace.calls()}`);
  return problems;
}

test('REQ-1389 must-keep: run-figures reads the ACL once and figures with previews side by side', async () => {
  assert.deepEqual(verdict(await runFigures('none')), []);
});
test('REQ-1389 must-fail: previews waiting for figures is caught', async () => {
  const problems = verdict(await runFigures('serial'));
  process.stdout.write(`planted serial: ${problems.join('; ')}\n`);
  assert.ok(problems.includes('previews wait for figures'), problems.join('; '));
});
test('REQ-1389 must-fail: a repeated ACL identity read is caught', async () => {
  const problems = verdict(await runFigures('acl'));
  process.stdout.write(`planted acl: ${problems.join('; ')}\n`);
  assert.ok(problems.some((p) => /identity read 2 times/.test(p)), problems.join('; '));
});
