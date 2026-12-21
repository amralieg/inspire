// REQ-1560: agents cannot read GitHub CI, so a CI job writes the run conclusion and the failing job log tail to a file.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const FIXTURE = [
  '2026-12-21T05:01:02.1234567Z ##[group]Run node --test backend/test/*.test.js',
  '2026-12-21T05:01:03.0000000Z \u001b[31m✖ C49-UPG-02: get-status 404 then an import 404 (206.9ms)\u001b[0m',
  '2026-12-21T05:01:03.1000000Z ✔ some passing test (1ms)',
  '2026-12-21T05:01:04.0000000Z   Error: server.js exited with 1: Cannot find module \'express\'',
  '2026-12-21T05:01:05.0000000Z not ok 7 - second failure',
  '2026-12-21T05:01:06.0000000Z ##[error]Process completed with exit code 1.',
].join('\n');

async function load() {
  return import(pathToFileURL(path.join(__dirname, '..', '..', 'scripts', 'ci_failure_digest.mjs')).href);
}

test('REQ-1560: parseJobLog strips timestamps and colour and lists failing tests, errors and the tail', async () => {
  const { parseJobLog } = await load();
  const r = parseJobLog(FIXTURE, { tail: 3 });
  assert.deepEqual(r.failingTests, ['C49-UPG-02: get-status 404 then an import 404 (206.9ms)', 'second failure']);
  assert.ok(r.errorLines.some((l) => /Cannot find module 'express'/.test(l)));
  assert.ok(r.errorLines.some((l) => l.includes('Process completed with exit code 1')));
  assert.equal(r.tail.length, 3);
  assert.doesNotMatch(r.tail.join('\n'), /\u001b|2026-12-21T/);
});

test('REQ-1560: buildDigest names the run conclusion and each failed job, and a green run says so', async () => {
  const { buildDigest } = await load();
  const red = buildDigest({ id: 9, conclusion: 'failure', head_sha: 'abc123', html_url: 'u' },
    [{ name: 'backend', conclusion: 'failure', log: FIXTURE }, { name: 'frontend', conclusion: 'success' }], { tail: 2 });
  assert.match(red, /run 9: failure/);
  assert.match(red, /abc123/);
  assert.match(red, /### backend: failure/);
  assert.match(red, /C49-UPG-02/);
  assert.doesNotMatch(red, /### frontend/);
  const green = buildDigest({ id: 10, conclusion: 'success', head_sha: 'def' }, [{ name: 'backend', conclusion: 'success' }]);
  assert.match(green, /run 10: success/);
  assert.match(green, /no failed jobs/);
});
