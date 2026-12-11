const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../lib/showcase');

// REQ-085: the nyctaxi and tpcds showcase demos record a My work route, so My work does not 404 in them.
const ALL = S.loadShowcases();

for (const id of ['nyctaxi', 'tpcds-retail']) {
  test(`REQ-085: the ${id} showcase demo records POST /api/my_work for every MVP it lists`, () => {
    const mvps = Object.entries(ALL[id].mvps);
    assert.ok(mvps.length > 0, 'the demo lists an MVP');
    for (const [mvp, bundle] of mvps) {
      const keys = Object.keys(bundle.api).filter((k) => k.startsWith('POST /api/my_work'));
      assert.ok(keys.length > 0, `${id}/${mvp} has no recorded My work answer`);
    }
  });
}

// REQ-085 (r085): the recorded My work of each demo lists that demo's MVP activity with a status and a record to open; an empty recording (total 0) hides the route's point.
for (const id of ['nyctaxi', 'tpcds-retail']) {
  test(`REQ-085: the ${id} showcase records a My work answer that lists the demo MVP activity with status and a record link`, () => {
    for (const [mvp, bundle] of Object.entries(ALL[id].mvps)) {
      const key = Object.keys(bundle.api).find((k) => k.startsWith('POST /api/my_work') && k.includes('"window":"all"'));
      assert.ok(key, `${id}/${mvp} records the all-time My work answer`);
      const { status, body } = bundle.api[key];
      assert.equal(status, 200, `${id}/${mvp} My work answers 200`);
      assert.ok(body.total > 0 && body.activity.length > 0, `${id}/${mvp} My work lists activity (recorded total ${body.total})`);
      for (const a of body.activity) {
        assert.ok(a.status, `${id}/${mvp} activity row ${a.key} has a status`);
        assert.ok(a.key && a.page === Object.keys(body.pages)[0], `${id}/${mvp} activity row links to a record of the MVP page`);
      }
    }
  });
}
