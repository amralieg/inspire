const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

test('REQ-1285 REQ-406: a table the read plan finds unreadable is refused at the run check and the launch with a permissions list', async () => {
  const opts = { tables: ['main.s.orders'], scope: 'main.s.orders', unseenTables: ['main.s.orders'] };
  for (const got of [await launch({ ...opts, route: '/api/run/check' }), await launch(opts)]) {
    assert.equal(got.status, 403, got.text);
    assert.deepEqual(got.data.unreadable, ['main.s.orders']);
    assert.equal(got.data.request, 'person');
    assert.equal(got.data.permissions.length, 1, got.text);
    assert.ok(got.data.permissions[0].statements.includes('GRANT SELECT ON TABLE `main`.`s`.`orders` TO `pat.lee@example.com`'), got.text);
    assert.equal(got.jobs.length, 0);
  }
});
