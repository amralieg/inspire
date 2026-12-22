const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { previewCheckMs, LAUNCH_CHECK_MS } = require('../lib/launchDeadline');
const RCJ = require('../lib/runCheckJobs');

const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('REQ-1237: the launch check runs on the board, so it keeps the same bound as the run check that passed it', () => {
  assert.ok(RCJ.WORK_MS > LAUNCH_CHECK_MS);
  assert.equal(previewCheckMs({}, RCJ.WORK_MS), RCJ.WORK_MS);
  const body = server.slice(server.indexOf('async function checkLaunchReads('));
  const bound = body.slice(0, body.indexOf('\n}\n'));
  assert.ok(/previewCheckMs\(process\.env, RCJ\.WORK_MS\)\);\s*$/.test(bound), 'checkLaunchReads ends with the background bound');
  assert.ok(!/launchCheckMs\(/.test(bound), 'no 50 s bound on a check that passed in the wizard');
});
