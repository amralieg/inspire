const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { listen } = require('./support/implementApp');
const S = require('../lib/showcase');
const { appShellFiles, appShellPayload, bundledAppShellText } = require('../lib/appShell');

const PERIODS = [{ window: 'today' }, { window: 'week' }, { window: 'month' }, { window: 'all' }, { from: '2026-11-01', to: '2026-11-02' }];

for (const id of ['nyctaxi', 'tpcds-retail']) {
  test(`REQ-085: opening My work in the served ${id} demo answers every period with no 404`, async () => {
    const app = express();
    app.use(express.json());
    S.registerShowcaseRoutes(app, { shellFiles: appShellFiles(appShellPayload(bundledAppShellText())), log: { error: (m) => { throw new Error(m); } } });
    const srv = await listen(app);
    const failed = [];
    let checked = 0;
    try {
      const mvps = Object.entries(S.loadShowcases()[id].mvps);
      assert.ok(mvps.length > 0, 'the demo lists an MVP');
      for (const [mvp, rec] of mvps) {
        for (const page of rec.api['GET /api/app'].body.pages) {
          for (const period of PERIODS) {
            const r = await fetch(`${srv.url}/showcase/${id}/mvp/${mvp}/api/my_work`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: page.id, ...period }) });
            checked += 1;
            if (r.status >= 400) failed.push(`${id}/${mvp} ${page.id} ${JSON.stringify(period)} -> ${r.status}`);
          }
        }
      }
    } finally { await srv.close(); }
    assert.ok(checked >= PERIODS.length, `checked ${checked}`);
    assert.deepEqual(failed, []);
  });
}
