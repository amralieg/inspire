// REQ-1419: with no __inspire_session table a person who did not launch the session gets 403 on the session routes, and a manager is not let in
// on a scope that was never read (the App's own read failed, only the person's read said "not found").
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
const failScopeRead = (messageFor) => {
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement)) {
      const auth = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '');
      const message = messageFor(auth.includes(S.APP_TOKEN)); 
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};

const UC = '&use_case_id=N01-U01';
let sid = 9600;
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const url = (id) => `${route}?${W.DB}&session_id=${id}${route.endsWith('answers') ? UC : ''}`;
  test(`REQ-1419 ${route}: a non-launcher gets 403 when the session table is missing`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = failScopeRead(() => MISSING);
    let got;
    try { got = await S.request('GET', url(id), { person: W.READER }); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  if (route.endsWith('answers')) test(`REQ-1419 ${route}: a manager is refused an unprobed scope (App read failed, person read missing)`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER }, managers: [W.READER] });
    const restore = failScopeRead((isApp) => (isApp ? '[INTERNAL_ERROR] app read failed' : MISSING));
    let got;
    try { got = await S.request('GET', url(id), { person: W.READER }); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1419 ${route}: a manager still sees a session whose table the App read as missing`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER }, managers: [W.READER] });
    const restore = failScopeRead(() => MISSING);
    let got;
    try { got = await S.request('GET', url(id), { person: W.READER }); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
  });
}
