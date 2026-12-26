const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require('../lib/showcase');

// REQ-085: every showcase demo records a My work answer for every MVP, so My work does not 404 in a demo.
const IDS = ['nyctaxi', 'tpcds-retail'];
const withoutMyWork = (all) => IDS.flatMap((id) => Object.entries(all[id].mvps)
  .filter(([, b]) => !Object.keys(b.api).some((k) => k.startsWith('POST /api/my_work')))
  .map(([mvp]) => `${id}/${mvp}`));

test('REQ-085 must-keep: the shipped demos record My work for every MVP', () => {
  const all = S.loadShowcases();
  for (const id of IDS) assert.ok(Object.keys(all[id].mvps).length > 0, `${id} lists an MVP`);
  assert.deepEqual(withoutMyWork(all), []);
});

test('REQ-085 must-fail: a demo copy whose first MVP lost its My work answer is caught', () => {
  const real = S.loadShowcases();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req085-'));
  try {
    for (const id of IDS) {
      const copy = JSON.parse(JSON.stringify(real[id]));
      if (id === 'nyctaxi') {
        const first = Object.values(copy.mvps)[0];
        for (const k of Object.keys(first.api)) if (k.startsWith('POST /api/my_work')) delete first.api[k];
      }
      fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(copy));
    }
    const planted = S.loadShowcases(dir);
    const missing = withoutMyWork(planted);
    assert.equal(missing.length, 1);
    assert.ok(missing[0].startsWith('nyctaxi/'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
