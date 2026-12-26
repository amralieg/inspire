const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/requestPerson');

const PERSON = ['pat.lee', 'example.com'].join('@');
const SP = { userName: '5d1e7c3a-9b2f-4e6a-8c4d-1f2e3a4b5c6d', displayName: 'app-q7k2m9 inspire-ai', applicationId: '5d1e7c3a-9b2f-4e6a-8c4d-1f2e3a4b5c6d' };

function reader(byToken) {
  const asked = [];
  const read = async (token) => {
    asked.push(token);
    const [status, data] = byToken[token] || [401, { detail: 'Invalid access token' }];
    return { ok: status >= 200 && status < 300, status, data };
  };
  return { read, asked };
}

const req = (headers = {}, dbToken = 'sp-token', dbTokenKind = P.APP_TOKEN) => ({ headers, dbToken, dbTokenKind });

test('the forwarded headers name the person first, by email, then preferred user name, then user id, with no SCIM call', async () => {
  const { read, asked } = reader({});
  const cases = [
    [{ 'x-forwarded-email': ` ${PERSON} `, 'x-forwarded-preferred-username': 'Pat', 'x-forwarded-user': 'u1' }, { username: PERSON, display_name: 'Pat', source: 'forwarded_headers' }],
    [{ 'x-forwarded-preferred-username': PERSON, 'x-forwarded-user': 'u1' }, { username: PERSON, display_name: PERSON, source: 'forwarded_headers' }],
    [{ 'x-forwarded-user': 'u1' }, { username: 'u1', display_name: 'u1', source: 'forwarded_headers' }],
    [{ 'x-forwarded-email': [PERSON, 'other'] }, { username: PERSON, display_name: PERSON, source: 'forwarded_headers' }],
  ];
  for (const [headers, want] of cases) assert.deepEqual(await P.requestPerson(req(headers), read), want, JSON.stringify(headers));
  assert.deepEqual(asked, []);
});

test('with no forwarded headers the forwarded token names the person through SCIM, with or without the Bearer word', async () => {
  for (const sent of ['person-token', 'Bearer person-token', 'bearer  person-token']) {
    const { read, asked } = reader({ 'person-token': [200, { userName: PERSON, displayName: 'Pat Lee' }], 'sp-token': [200, SP] });
    assert.deepEqual(await P.requestPerson(req({ 'x-forwarded-access-token': sent }), read), { username: PERSON, display_name: 'Pat Lee', source: 'forwarded_token' });
    assert.deepEqual(asked, ['person-token']);
  }
});

test('the App\u2019s own token never names a person: the service principal is reported as such, with no user name', async () => {
  const { read } = reader({ 'sp-token': [200, SP] });
  assert.deepEqual(await P.requestPerson(req(), read), { username: '', display_name: '', source: 'service_principal', service_principal: SP.displayName });
  const failing = reader({ 'person-token': [403, { message: 'scope iam.current-user:read is missing' }], 'sp-token': [200, SP] });
  assert.deepEqual(await P.requestPerson(req({ 'x-forwarded-access-token': 'person-token' }), failing.read),
    { username: '', display_name: '', source: 'service_principal', service_principal: SP.displayName });
  assert.deepEqual(failing.asked, ['person-token', 'sp-token']);
  const unknown = reader({});
  assert.deepEqual(await P.requestPerson(req(), unknown.read),
    { username: '', display_name: '', source: 'service_principal', service_principal: '', error: { status: 401, message: 'Invalid access token' } });
});

test('a personal token keeps today\u2019s behavior and says it came from the request token; a service principal behind it is still not a person', async () => {
  const { read } = reader({ pat: [200, { emails: [{ value: PERSON }] }] });
  assert.deepEqual(await P.requestPerson(req({}, 'pat', P.PERSON_TOKEN), read), { username: PERSON, display_name: PERSON, source: 'request_token' });
  assert.deepEqual(await P.requestPerson({ headers: {}, dbToken: 'pat' }, read), { username: PERSON, display_name: PERSON, source: 'request_token' },
    'a token no middleware marked is not the App\u2019s own');
  const sp = reader({ 'sp-oauth': [200, SP] });
  assert.equal((await P.requestPerson(req({}, 'sp-oauth', P.PERSON_TOKEN), sp.read)).source, 'service_principal');
  const bad = reader({});
  assert.deepEqual(await P.requestPerson(req({}, 'pat', P.PERSON_TOKEN), bad.read),
    { username: '', display_name: '', source: 'request_token', error: { status: 401, message: 'Invalid access token' } });
  assert.deepEqual(await P.requestPerson(req({}, '', P.PERSON_TOKEN), bad.read), { username: '', display_name: '', source: 'service_principal', service_principal: '' });
});

test('the person\u2019s token for SQL is the forwarded token, else the request token only when it is not the App\u2019s own', () => {
  assert.equal(P.personTokenOf(req({ 'x-forwarded-access-token': 'Bearer person-token' })), 'person-token');
  assert.equal(P.personTokenOf(req()), '');
  assert.equal(P.personTokenOf(req({}, 'pat', P.PERSON_TOKEN)), 'pat');
  assert.equal(P.forwardedTokenOf(req({}, 'pat', P.PERSON_TOKEN)), '');
});

test('the forwarded token is read by one helper: the Apps header only, its first value, trimmed and without Bearer', () => {
  const cases = [
    [{ 'x-forwarded-access-token': 'Bearer person-token' }, 'person-token'], [{ 'x-forwarded-access-token': '  bearer   person-token  ' }, 'person-token'],
    [{ 'x-forwarded-access-token': 'person-token' }, 'person-token'], [{ 'x-forwarded-access-token': ['Bearer first', 'second'] }, 'first'],
    [{ 'x-forwarded-access-token': 'Bearer ' }, ''], [{ 'x-forwarded-access-token': '' }, ''], [{}, ''],
    [{ authorization: 'Bearer pat', 'x-db-pat-token': 'pat' }, ''],
  ];
  for (const [headers, want] of cases) assert.equal(P.forwardedTokenOf(req(headers, 'pat', P.PERSON_TOKEN)), want, JSON.stringify(headers));
  assert.equal(P.forwardedTokenOf(null), '');
  assert.equal(P.forwardedTokenOf({}), '');
});

test('no backend source reads the forwarded token header except the one helper', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.resolve(__dirname, '..');
  const reads = /(?:headers\s*\[|\.get\(|\bheader\(|headerText\([^,()]*,)\s*['"`]x-forwarded-access-token/gi;
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'test', 'dist', 'build'].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /\.(c?js|mjs)$/.test(entry.name)) {
        for (const match of fs.readFileSync(full, 'utf8').matchAll(reads)) found.push(`${path.relative(root, full)}: ${match[0]}`);
      }
    }
  };
  walk(root);
  assert.deepEqual(found, [`${path.join('lib', 'requestPerson.js')}: headerText(req, 'x-forwarded-access-token`]);
  for (const sample of ["req.headers['x-forwarded-access-token']", 'headers["X-Forwarded-Access-Token"]', "req.get('x-forwarded-access-token')",
    "req.header('x-forwarded-access-token')"]) assert.match(sample, new RegExp(reads.source, 'i'), `the sweep sees ${sample}`);
  assert.doesNotMatch("const NAMES = ['x-forwarded-access-token', 'x-forwarded-email'];", new RegExp(reads.source, 'i'), 'a list of names to forward is no read');
});

test('the problem text says why there is no person, and /api/me says where the person came from', () => {
  assert.equal(P.personProblem({ username: PERSON }), '');
  assert.equal(P.personProblem({ username: '', source: 'service_principal' }), P.ONLY_SERVICE_PRINCIPAL);
  assert.equal(P.personProblem({ username: '', error: { status: 401, message: 'Invalid access token' } }), 'your sign-in could not be read: Invalid access token');
  assert.deepEqual(P.meResponse({ username: PERSON, display_name: 'Pat Lee', source: 'forwarded_token' }), { username: PERSON, displayName: 'Pat Lee', source: 'forwarded_token' });
  assert.deepEqual(P.meResponse({ username: '', display_name: '', source: 'service_principal', service_principal: 'sp' }),
    { username: '', displayName: '', source: 'service_principal', service_principal: 'sp', why: P.ONLY_SERVICE_PRINCIPAL });
});

test('D-C166-11: under the no-person-grants header every grant, ACL, owner and membership write is not run, and reads and other writes still go', async () => {
  const st = (s) => JSON.stringify({ warehouse_id: 'w', statement: s });
  const writes = [
    ['POST', '/api/2.0/sql/statements', st('GRANT SELECT ON TABLE c.s.t TO `u`')],
    ['POST', '/api/2.0/sql/statements/', st('  -- note\n/* x */ revoke ALL PRIVILEGES ON CATALOG c FROM `u`')],
    ['POST', '/api/2.0/sql/statements', st('ALTER TABLE c.s.t OWNER TO `u`')],
    ['POST', '/api/2.0/sql/statements', st('ALTER SCHEMA c.s SET OWNER TO `u`')],
    ['PATCH', '/api/2.0/permissions/directories/12', '{"access_control_list":[]}'],
    ['PATCH', '/api/2.0/permissions/genie/abc', '{"access_control_list":[]}'],
    ['PUT', '/api/2.0/permissions/jobs/5?x=1', '{}'],
    ['PATCH', '/api/2.1/unity-catalog/permissions/catalog/c', '{"changes":[]}'],
    ['PATCH', '/api/2.1/unity-catalog/catalogs/c', '{"owner":"u"}'],
    ['PATCH', '/api/2.0/preview/scim/v2/Groups/1', '{"Operations":[]}'],
    ['PUT', '/api/2.0/preview/accounts/access-control/rule-sets', '{}'],
    ['POST', '/api/2.1/jobs/create', JSON.stringify({ tasks: [{ notebook_task: { notebook_path: '/Shared/inspire/dbx_generate_demo_data' } }] })],
    ['POST', '/api/2.1/jobs/runs/submit', JSON.stringify({ tasks: [{ spark_python_task: { python_file: '/Shared/inspire/dbx_generate_demo_data.py' } }] })],
  ];
  const free = [
    ['GET', '/api/2.0/permissions/directories/12', undefined],
    ['POST', '/api/2.0/sql/statements', st('SELECT 1')],
    ['POST', '/api/2.0/sql/statements', st('SHOW GRANTS ON TABLE c.s.t')],
    ['POST', '/api/2.0/workspace/mkdirs', '{"path":"/Users/x"}'],
    ['PATCH', '/api/2.1/unity-catalog/tables/c.s.t', '{"comment":"c"}'],
    ['POST', '/api/2.1/jobs/create', JSON.stringify({ tasks: [{ notebook_task: { notebook_path: '/Shared/inspire/inspire_discover' } }] })],
  ];
  const under = (headers) => new Promise((done) => P.withoutGrantsWhenAsked({ headers }, {}, () => setImmediate(() => done([...writes, ...free].map(([method, path, body]) => P.grantNotRun(path, { method, body }))))));
  const held = await under({ [P.NO_PERSON_GRANTS_HEADER]: '1' });
  assert.deepEqual(held.slice(0, writes.length).map((t) => /^not run: .+ \(this request asked go\/inspire to change no grants\)$/.test(t)), writes.map(() => true), held.join('\n'));
  assert.deepEqual(held.slice(writes.length), free.map(() => ''));
  assert.match(held[0], /^not run: GRANT SELECT ON TABLE c\.s\.t TO `u`/);
  assert.match(held[4], /^not run: PATCH \/api\/2\.0\/permissions\/directories\/12 /);
  for (const headers of [{}, { [P.NO_PERSON_GRANTS_HEADER]: '' }]) assert.deepEqual(await under(headers), [...writes, ...free].map(() => ''), JSON.stringify(headers));
  assert.equal(P.grantNotRun('/api/2.0/permissions/directories/12', { method: 'PATCH', body: '{}' }), '', 'outside a request nothing is held');
});

test('D-C166-11 Low 5: a grant anywhere in the statement or through EXECUTE IMMEDIATE is not run; grant words inside text, names and comments still run', async () => {
  const st = (s) => JSON.stringify({ warehouse_id: 'w', statement: s });
  const writes = [
    "EXECUTE IMMEDIATE 'GRANT SELECT ON TABLE c.s.t TO u'",
    "execute /* x */ immediate 'GR' || 'ANT SELECT ON TABLE c.s.t TO u'",
    'SELECT 1; GRANT SELECT ON TABLE c.s.t TO `u`',
    "BEGIN\n  REVOKE SELECT ON TABLE c.s.t FROM `u`;\nEND",
  ];
  const free = ["INSERT INTO c.s.log VALUES ('ask the owner to grant it')", 'SELECT `grant` FROM c.s.t', 'SELECT 1 -- then grant it', 'SELECT grantee FROM system.information_schema.table_privileges'];
  const got = await new Promise((done) => P.withoutGrantsWhenAsked({ headers: { [P.NO_PERSON_GRANTS_HEADER]: '1' } }, {}, () => setImmediate(() => done([...writes, ...free].map((s) => P.grantNotRun('/api/2.0/sql/statements', { method: 'POST', body: st(s) }))))));
  assert.deepEqual(got.slice(0, writes.length).map((t) => t.startsWith('not run: ')), writes.map(() => true), got.join('\n'));
  assert.deepEqual(got.slice(writes.length), free.map(() => ''));
  assert.match(got[3], /^not run: BEGIN REVOKE SELECT ON TABLE c\.s\.t FROM `u`; END /);
});

test('D-C166-11 High 2: the held header is forwarded to every App page go/inspire calls with the person token, and only when held', async () => {
  assert.deepEqual(P.noPersonGrantsHeaders({ headers: {} }), {});
  assert.deepEqual(P.noPersonGrantsHeaders({ headers: { [P.NO_PERSON_GRANTS_HEADER]: '1' } }), { [P.NO_PERSON_GRANTS_HEADER]: '1' });
  const inside = await new Promise((done) => P.withoutGrantsWhenAsked({ headers: { [P.NO_PERSON_GRANTS_HEADER]: '1' } }, {}, () => setImmediate(() => done(P.noPersonGrantsHeaders({ headers: {} })))));
  assert.deepEqual(inside, { [P.NO_PERSON_GRANTS_HEADER]: '1' });
});

test('D-C166-11 High 6: under the header an implement-class job is never created and only a job this request created is run', async () => {
  const fake = (id) => ({ ok: true, clone: () => ({ text: async () => `{"job_id": ${id}}` }) });
  const got = await new Promise((done) => P.withoutGrantsWhenAsked({ headers: { [P.NO_PERSON_GRANTS_HEADER]: '1' } }, {}, () => setImmediate(async () => {
    const before = P.grantNotRun('/api/2.1/jobs/run-now', { method: 'POST', body: '{"job_id": 9007199254740993}' });
    await P.noteJobCreated('/api/2.1/jobs/create', fake('9007199254740993'));
    done([
      before,
      P.grantNotRun('/api/2.1/jobs/run-now', { method: 'POST', body: '{"job_id": 9007199254740993}' }),
      P.grantNotRun('/api/2.1/jobs/run-now', { method: 'POST', body: '{"job_id": 77}' }),
      P.grantNotRun('/api/2.1/jobs/runs/repair', { method: 'POST', body: '{"run_id": 5}' }),
      P.grantNotRun('/api/2.1/jobs/create', { method: 'POST', body: JSON.stringify({ name: 'b', tags: { dbx_inspire_ai_type: 'implement' } }) }),
      P.grantNotRun('/api/2.1/jobs/create', { method: 'POST', body: JSON.stringify({ name: 'd', tags: { dbx_inspire_ai_type: 'discovery' } }) }),
    ]);
  })));
  assert.deepEqual(got.map((t) => t.startsWith('not run: ')), [true, false, true, true, true, false], got.join('\n'));
  assert.equal(P.grantNotRun('/api/2.1/jobs/run-now', { method: 'POST', body: '{"job_id": 77}' }), '');
});
