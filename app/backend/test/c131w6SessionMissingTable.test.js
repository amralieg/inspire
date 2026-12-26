// REQ-1419 (follow-up of REQ-1410): when the App's own read of __inspire_session says the table is missing, the person's own read is still tried
// (a person who can read the table must not be shown a session whose scope they cannot read), and only a table missing for both is "no session".
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
const ONE = /WHERE session_id = 6001 LIMIT 1/;
let installed = false;
const mode = { appMissing: false, personMissing: false };
function install() {
  if (installed) return;
  installed = true;
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    const u = new URL(String(url));
    const auth = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    let sql = '';
    try { sql = String(JSON.parse(opts.body).statement || ''); } catch { sql = ''; }
    if (u.pathname === '/api/2.0/sql/statements' && ONE.test(sql) && /__inspire_session/.test(sql)) {
      if ((token === S.APP_TOKEN && mode.appMissing) || (token === S.PERSON_TOKEN && mode.personMissing)) {
        return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), json: async () => ({ statement_id: 's1', status: { state: 'FAILED', error: { message: MISSING } } }),
          text: async () => '', arrayBuffer: async () => Buffer.from('') };
      }
    }
    return base(url, opts);
  };
}
const route = `/api/inspire/value/answers?${W.DB}&session_id=${W.SECRET}&use_case_id=N01-U01`;

test('REQ-1419: App read says the table is missing, the person reads a scope they cannot read: 403', async () => {
  await W.seed({ sessionLaunchers: {} });
  install();
  Object.assign(mode, { appMissing: true, personMissing: false });
  const got = await S.request('GET', route, { person: W.READER });
  assert.equal(got.status, 403, got.text.slice(0, 300));
});

test('REQ-1419 keep: the table is missing for the App and for the person, nobody launched it: no scope to hide, not 403', async () => {
  await W.seed({ sessionLaunchers: {} });
  install();
  Object.assign(mode, { appMissing: true, personMissing: true });
  const got = await S.request('GET', route, { person: W.READER });
  assert.notEqual(got.status, 403, got.text.slice(0, 300));
});
