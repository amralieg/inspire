// SEC-02 AT2 (F4; REQ-518): every route that returns the content of a session goes through the ONE session check SEC-01 built for
// /api/inspire/session (sessionHiddenFrom): only the launcher, or a person whose own token reads every table of the session's scope, gets
// it. Anyone else gets 403 with request 'person' and no session content. Cross-session reads (all_sessions, the latest-session fallback,
// totals, portfolio, feedback by business) leave out the sessions the person may not see.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const SECRET_TEXT = /SecretCo|Secret margin plan|SecretCo results/;
const one = (path) => `${path}${path.includes('?') ? '&' : '?'}${W.DB}&session_id=${W.SECRET}`;
const UC = '&use_case_id=N01-U01';
// Routes that name one session. Each must refuse READER, who did not launch it and cannot read main.s.orders.
const SESSION_ROUTES = [
  ['steps', 'GET', one('/api/inspire/steps')],
  ['step-results', 'GET', one('/api/inspire/step-results')],
  ['usecases of a session', 'GET', one('/api/inspire/usecases')],
  ['results of a session', 'GET', one('/api/inspire/results')],
  ['genie-progress', 'GET', one('/api/inspire/genie-progress') + '&use_case_ids=N01-U01'],
  ['value', 'GET', one('/api/inspire/value')],
  ['value estimates', 'GET', one('/api/inspire/value/estimates')],
  ['value totals', 'GET', one('/api/inspire/value/totals')],
  ['value answers', 'GET', one('/api/inspire/value/answers') + UC],
  ['implement context', 'GET', one('/api/inspire/implement/context') + UC],
  ['implement history', 'GET', one('/api/inspire/implement/history') + UC],
  ['implement status', 'GET', one('/api/inspire/implement/status') + UC],
  ['implement diagnostics', 'GET', one('/api/inspire/implement/diagnostics') + UC],
  ['implement usecase-assets', 'GET', one('/api/inspire/implement/usecase-assets')],
  ['implement live', 'GET', one('/api/inspire/implement/live') + UC],
];

for (const [label, method, path] of SESSION_ROUTES) {
  test(`AT2 ${label}: a person who did not launch the session and cannot read its scope gets 403 with request 'person'`, async () => {
    await W.seed();
    const got = await S.request(method, path, { person: W.READER });
    assert.equal(got.status, 403, `AT2 ${label}: Not implemented: answers ${got.status}, not 403, to ${W.READER} (no session check on this route): ${got.text.slice(0, 240)}`);
    assert.equal(got.data && got.data.request, 'person', `AT2 ${label}: the refusal is a Request for Access for the person: ${got.text.slice(0, 240)}`);
    assert.ok(!SECRET_TEXT.test(got.text), `AT2 ${label}: the refusal carries no session content: ${got.text.slice(0, 240)}`);
  });
}

// Reads across sessions: the hidden session's content must appear nowhere.
const CROSS = [
  ['usecases all_sessions', `/api/inspire/usecases?${W.DB}&all_sessions=1`],
  ['results latest fallback', `/api/inspire/results?${W.DB}`],
  ['value totals of every run', `/api/inspire/value/totals?${W.DB}`],
  ['value estimates of every run', `/api/inspire/value/estimates?${W.DB}`],
  ['portfolio', `/api/inspire/portfolio?${W.DB}`],
  ['feedback by business', `/api/inspire/feedback?${W.DB}&business_name=SecretCo`],
];

for (const [label, path] of CROSS) {
  test(`AT2 ${label}: the sessions the person may not see are left out`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: W.READER });
    const leaked = got.status === 200 && SECRET_TEXT.test(got.text);
    const askedScope = S.state.calls.some((c) => /__inspire_session/.test(c.statement || '') && /tables_str/.test(c.statement || '') && /6001/.test(c.statement || ''));
    assert.ok(!leaked, `AT2 ${label}: Not implemented: the hidden session's content reaches ${W.READER}: ${got.text.slice(0, 240)}`);
    assert.ok(got.status === 403 || askedScope, `AT2 ${label}: Not implemented: answered ${got.status} without checking the scope of any session it covers (no visibleSessions filter)`);
  });
}

test('AT2 CUJ2 control: the launcher opens their own session and its steps, results and use cases (200)', async () => {
  await W.seed();
  for (const path of [one('/api/inspire/steps'), one('/api/inspire/results'), one('/api/inspire/usecases'), one('/api/inspire/session')]) {
    const got = await S.request('GET', path, { person: W.LAUNCHER });
    assert.equal(got.status, 200, `${path}: ${got.text.slice(0, 240)}`);
  }
});

test('AT2 CUJ2 control: a colleague who can read every table of the scope opens the session (200)', async () => {
  await W.seed();
  const got = await S.request('GET', one('/api/inspire/session'), { person: W.COLLEAGUE });
  assert.equal(got.status, 200, got.text.slice(0, 240));
});

test('a first-run database with no use case table answers genie-progress as 0 of 0, with no SQL text (RC9-A-05)', async () => {
  S.reset({ sessionLaunchers: { 123: W.LAUNCHER }, sqlHook: (sql) => (/selected_total/.test(sql)
    ? { statement_id: 's1', status: { state: 'FAILED', error: { message: `[TABLE_OR_VIEW_NOT_FOUND] The table or view cat.sch.__inspire_usecases cannot be found. ${sql}` } } } : null) });
  const got = await S.request('GET', `/api/inspire/genie-progress?${W.DB}&session_id=123&use_case_ids=N01-U01`, { person: W.LAUNCHER });
  assert.equal(got.status, 200, got.text);
  assert.equal(got.data.selected_total, 0);
  assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND|SELECT/);
});

// C75-VALUETOTALS-403: the scope read of the one session check failed (busy or refused read as the App) and was read as an empty scope, so a person
// who can open the session got 403 "you did not launch it" with no table named on value/totals and every route that shares refuseHiddenSession.
// The scope is read again as the person; a read that fails every time is an error, never the "you did not launch it" refusal.
const scopeReadFailing = (failures, message = '[INSUFFICIENT_PERMISSIONS] scope read refused') => {
  const base = global.fetch;
  let left = failures;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement) && left > 0) {
      left -= 1;
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
// Each scope read answers with the next message in turn (null: the real answer); reads after the list is used up are real.
const scopeReadsAnswering = (messages) => {
  const base = global.fetch;
  const left = [...messages];
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement) && left.length) {
      const message = left.shift();
      if (message) return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
const SHARED_CHECK = ['/api/inspire/value', '/api/inspire/value/totals', '/api/inspire/value/estimates', '/api/inspire/run-figures'];
for (const route of SHARED_CHECK) {
  test(`C75-VALUETOTALS-403 ${route}: a colleague who can read the scope is not refused when the first scope read fails`, async () => {
    await W.seed();
    const restore = scopeReadFailing(1);
    try {
      const got = await S.request('GET', one(route), { person: W.COLLEAGUE });
      assert.equal(got.status, 200, `${route}: ${got.text.slice(0, 240)}`);
    } finally { restore(); }
  });
}
test('C75-VALUETOTALS-403: a scope read that always fails is an error, not "you did not launch it"', async () => {
  await W.seed();
  const restore = scopeReadFailing(99);
  try {
    const got = await S.request('GET', one('/api/inspire/value/totals'), { person: W.COLLEAGUE });
    assert.notEqual(got.data && got.data.request, 'person', `the refusal must not be the Request for Access: ${got.text.slice(0, 240)}`);
    assert.match(got.text, /scope read refused/);
  } finally { restore(); }
});

// REQ-1410: on a fresh install the first Discover launch is in the launch ledger before __inspire_session exists. The scope read of the one session
// check then fails with TABLE_OR_VIEW_NOT_FOUND: that is "no scope yet" (the launcher still sees the run, the read answers empty), never a 500.
// Any other failure of the same read stays an error.
// Each case has its own session id: an allowed session is cached per person, so one id would hide the scope read from the later cases.
let nextSid = 9100;
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  test(`REQ-1410 ${route}: a missing __inspire_session table answers 200 empty for the launcher`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: { [sid]: W.LAUNCHER } });
    const restore = scopeReadFailing(99, '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.');
    let got;
    try { got = await S.request('GET', `${route}?${W.DB}&session_id=${sid}${route.endsWith('answers') ? UC : ''}`, { person: W.LAUNCHER }); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
  });
  test(`REQ-1410 ${route}: any other scope read error stays a 500`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: { [sid]: W.LAUNCHER } });
    const restore = scopeReadFailing(99, '[INTERNAL_ERROR] scope read exploded');
    let got;
    try { got = await S.request('GET', `${route}?${W.DB}&session_id=${sid}${route.endsWith('answers') ? UC : ''}`, { person: W.LAUNCHER }); } finally { restore(); }
    assert.equal(got.status, 500, got.text.slice(0, 300));
  });
}

for (const route of ['/api/inspire/value/estimates', '/api/inspire/value', '/api/inspire/value/totals', '/api/inspire/steps', '/api/inspire/step-results', '/api/inspire/usecases', '/api/inspire/results']) {
  test(`REQ-1417 ${route}: a fresh install with no __inspire_session table is no scope for the launcher, never a 500`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: { [sid]: W.LAUNCHER } });
    const restore = scopeReadFailing(99, '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.');
    let got;
    try { got = await S.request('GET', `${route}?${W.DB}&session_id=${sid}${UC}&step=1`, { person: W.LAUNCHER }); } finally { restore(); }
    assert.ok(got.status < 500, `${route} answered ${got.status}: ${got.text.slice(0, 200)}`);
    assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
  });
}

// REQ-1410 (fix1410b): the walk had no launch record either (a catalog that never ran Inspire), and the person is not a launcher: the empty scope
// was refused as "could not check that you can read every table" (403). A missing __inspire_session with no launch record is no scope: 200.
// Must keep: the same missing table with a launch record of someone else, and a real unreadable table, still answer 403.
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const call = (sid, person) => S.request('GET', `${route}?${W.DB}&session_id=${sid}${route.endsWith('answers') ? UC : ''}`, { person });
  test(`REQ-1410 ${route}: a missing __inspire_session table and no launch record answers 200 for a person who is not a launcher`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: {} });
    const restore = scopeReadFailing(99, '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.');
    let got;
    try { got = await call(sid, W.READER); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.doesNotMatch(got.text, /could not check that you can read every table/);
  });
  test(`REQ-1410 ${route}: a missing __inspire_session table with another person's launch record stays 403`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: { [sid]: W.LAUNCHER } });
    const restore = scopeReadFailing(99, '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.');
    let got;
    try { got = await call(sid, W.READER); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1410 ${route}: a session whose scope holds a table the person cannot read stays 403`, async () => {
    await W.seed();
    const got = await S.request('GET', one(route) + (route.endsWith('answers') ? UC : ''), { person: W.READER });
    assert.equal(got.status, 403, got.text.slice(0, 300));
    assert.equal(got.data && got.data.request, 'person');
  });
}

// REQ-1410 fail closed (rev807): only the App's own read may say the table is missing. A 403 on the App read followed by a person's
// "not found" (a person who cannot see the _inspire schema gets that for a table that exists) must NOT mean "no session": 403 stays.
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  test(`REQ-1410 ${route}: an App read refused (403) and the person's read saying not found does not set no-session: stays 403`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: {} });
    const restore = scopeReadsAnswering(['[INSUFFICIENT_PERMISSIONS] scope read refused', '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.']);
    let got;
    try { got = await S.request('GET', `${route}?${W.DB}&session_id=${sid}${route.endsWith('answers') ? UC : ''}`, { person: W.READER }); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
}
