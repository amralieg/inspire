const test = require('node:test');
const assert = require('node:assert/strict');
const { listen } = require('./support/implementApp');
const { app } = require('../server');

test('REQ-036: the App serves a document title that reads inspire', async () => {
  const s = await listen(app);
  try {
    for (const p of ['/', '/some/deep/route']) {
      const html = await (await fetch(`${s.url}${p}`)).text();
      assert.equal(/<title>([^<]*)<\/title>/.exec(html)[1], 'inspire');
    }
  } finally {
    await s.close();
  }
});
