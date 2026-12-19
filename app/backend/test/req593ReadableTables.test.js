const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../lib/inspireJobParams');

test('REQ-593d/593e: the launch hands the job the tables the person can read, and a client value never survives', () => {
  assert.ok(J.INSPIRE_JOB_ONLY_PARAM_KEYS.includes('20_readable_tables'));
  const params = J.withReadableTables({ '20_readable_tables': '["forged"]' }, ['Main.S.Orders', 'main.s.orders', '`main`.`s`.`b`']);
  assert.equal(params['20_readable_tables'], '["main.s.b","main.s.orders"]');
  assert.equal(J.sanitizeInspireNotebookJobParams({ ...params, '00_business_name': 'Example Business', '15_operation': 'Discover Use Cases' })['20_readable_tables'], params['20_readable_tables']);
  assert.equal(Object.hasOwn(J.withReadableTables({ '20_readable_tables': '["forged"]' }, []), '20_readable_tables'), false);
});

test('REQ-593d/593e: the discover launch sets the list from the person-token listing', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const launch = server.split('async function launchDiscover')[1].split('triggerInspireNotebookJob')[0];
  assert.match(launch, /withReadableTables\(params, \(await scopeToProbe\(req/);
});
