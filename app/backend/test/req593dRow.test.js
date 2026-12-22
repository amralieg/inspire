// REQ-593d (discovery half): the App reads the person's tables with the person's token and hands the job only the tables that person can read.
// Must-keep: the list is the person-token listing, lower-cased, de-duplicated, and a client-sent list never survives. Must-fail: an empty listing sends no list
// at all (the job then reads nothing it was not given), and the Discover launch takes the list from the person-token listing, not the App's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../lib/inspireJobParams');

const PARAM = '20_readable_tables';

test('REQ-593d must-keep: the job gets exactly the readable tables, and a forged list is replaced', () => {
  const got = J.withReadableTables({ [PARAM]: '["main.s.secret"]' }, ['Main.S.Orders', 'main.s.orders', '`main`.`s`.`b`']);
  assert.deepEqual(JSON.parse(got[PARAM]), ['main.s.b', 'main.s.orders']);
  assert.ok(!got[PARAM].includes('secret'));
});

test('REQ-593d must-fail: no readable table means no list is passed, and a forged one is dropped', () => {
  assert.equal(Object.hasOwn(J.withReadableTables({ [PARAM]: '["main.s.secret"]' }, []), PARAM), false);
});

test('REQ-593d must-keep: the Discover launch builds the list from the person-token listing', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const launch = server.split('async function launchDiscover')[1].split('triggerInspireNotebookJob')[0];
  assert.match(launch, /withReadableTables\(params, \(await scopeToProbe\(req/);
});
