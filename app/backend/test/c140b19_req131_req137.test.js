const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const LIB = path.join(__dirname, '..', 'lib');
const busUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'permissionBus.js')).href;
const DENIED = "[PERMISSION_DENIED] User does not have USE SCHEMA on Schema 'c.s'.";
const GRANTS = ['GRANT USE CATALOG ON CATALOG `c` TO `pat@example.com`', 'GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `pat@example.com`'];
const PERSON_READS = ['GET /api/inspire/implement/principals', 'POST /api/inspire/implement/group-counts', 'POST /api/inspire/implement/describe-focus',
  'GET /api/inspire/implement/columns', 'GET /api/inspire/implement/values', 'POST /api/grouping/profile', 'GET /api/catalogs'];
const APP_JOBS = ['POST /api/inspire/implement/submit', 'POST /api/inspire/implement/rerun'];

function load(file, from, to) {
  const source = fs.readFileSync(path.join(LIB, file), 'utf8');
  if (!from) return require(path.join(LIB, file));
  assert.ok(source.includes(from), `mutation anchor present in ${file}`);
  const copy = path.join(LIB, `.c140b19_${process.pid}_${file}`);
  fs.writeFileSync(copy, source.replace(from, to));
  try { return require(copy); } finally { fs.unlinkSync(copy); delete require.cache[copy]; }
}

function identityProblems(RP) {
  const found = [];
  const moved = PERSON_READS.filter((k) => !RP.ROUTE_POLICY[k] || RP.identityFor(k) !== 'person');
  if (moved.length) found.push(`read-not-person:${moved.length}`);
  const jobs = APP_JOBS.filter((k) => RP.identityFor(k) !== 'app');
  if (jobs.length) found.push(`job-not-app:${jobs.length}`);
  return found;
}

async function dialogProblems(PE) {
  const { copyText } = await import(busUrl);
  const found = [];
  const send = (denial, message) => {
    const r = { req: { headers: { 'x-forwarded-email': 'pat@example.com' } }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
    PE.sendFailure(r, 500, message, null, denial);
    return r;
  };
  const refused = send(DENIED, 'Access to the schema was refused');
  if (refused.code !== 403) found.push('refusal-not-403');
  const statements = refused.body.permissions && refused.body.permissions[0] && refused.body.permissions[0].statements;
  if (JSON.stringify(statements) !== JSON.stringify(GRANTS)) found.push('grants-not-for-the-person');
  if (!copyText(refused.body.permissions || []).includes(GRANTS[1])) found.push('copy-lacks-grant');
  const plain = send('The table list timed out', 'The table list timed out');
  if (plain.code !== 500 || plain.body.permissions !== undefined) found.push('plain-failure-opens-dialog');
  return found;
}

test('REQ-131 must-keep: interactive reads run as the person and the jobs keep the App identity', () => {
  assert.deepEqual(identityProblems(load('routePolicy.js')), []);
});

test('REQ-131 must-fail: an identityFor that puts every route on the App, or every route on the person, is caught', () => {
  const allApp = identityProblems(load('routePolicy.js', "return entry && entry.identity === 'app' ? 'app' : 'person';", "return 'app';"));
  assert.ok(allApp.some((p) => p.startsWith('read-not-person')), allApp.join(','));
  const allPerson = identityProblems(load('routePolicy.js', "return entry && entry.identity === 'app' ? 'app' : 'person';", "return 'person';"));
  assert.ok(allPerson.some((p) => p.startsWith('job-not-app')), allPerson.join(','));
});

test('REQ-131 and REQ-137 must-keep: a refusal answers 403 with the exact GRANTs for the person, Copy carries them, other failures open no dialog', async () => {
  assert.deepEqual(await dialogProblems(load('permissionError.js')), []);
});

test('REQ-131 and REQ-137 must-fail: a sendFailure that keeps the status, or drops the denial from the body, is caught', async () => {
  const status = await dialogProblems(load('permissionError.js', 'const status = accessDenied(denial || message) ? 403 : code;', 'const status = code;'));
  assert.ok(status.includes('refusal-not-403'), status.join(','));
  const body = await dialogProblems(load('permissionError.js', '...failureBody(res, message, denial)', '...failureBody(res, message, null)'));
  assert.ok(body.includes('grants-not-for-the-person'), body.join(','));
});
