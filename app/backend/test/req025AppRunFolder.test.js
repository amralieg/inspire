const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../lib/inspireJobParams');

test('REQ-025/REQ-097: the Discover launch hands the job the App principal, and a client value never survives', () => {
  assert.equal(J.withAppPrincipal({ inspire_app_client_id: 'forged' }, ' app-sp-id ').inspire_app_client_id, 'app-sp-id');
  assert.equal(Object.hasOwn(J.withAppPrincipal({ inspire_app_client_id: 'forged' }, ''), 'inspire_app_client_id'), false);
});

test('REQ-025/REQ-097: launchDiscover sets the App principal from the App\'s own identity', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const launch = server.split('async function launchDiscover')[1].split('triggerInspireNotebookJob')[0];
  assert.match(launch, /withAppPrincipal\(params, ownServicePrincipalId\(\)\)/);
});
