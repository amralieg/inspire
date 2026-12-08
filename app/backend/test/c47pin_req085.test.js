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
