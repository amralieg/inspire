const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../../scripts/live_walk/mvpChecks.mjs')).href);

test('REQ-1398 R01 must-keep: Open App, or a ready MVP that delivers no App with every delivered asset green', async () => {
  const { mvpOffered } = await load();
  assert.equal(mvpOffered({ body: '1 of 1 MVP ready', href: 'h' }).rag, 'PASS');
  assert.equal(mvpOffered({ body: 'MVP READY / 1 Genie Agent delivered / Genie Agent Live / App Not in this MVP' }).rag, 'PASS');
  assert.equal(mvpOffered({ body: '1 of 1 MVP ready / 1 Genie Agent and 1 Dashboard delivered / Genie Agent Live / Dashboard Published' }).rag, 'PASS');
});

test('REQ-1398 R01 must-fail: an MVP that delivers an App but offers no Open App link is caught, whatever else is live', async () => {
  const { mvpOffered } = await load();
  assert.match(mvpOffered({ body: 'MVP READY / 1 Genie Agent, 1 App delivered / Genie Agent Live / App Compute failed' }).cause, /no Open App link though the MVP delivers .*App/);
  assert.equal(mvpOffered({ body: 'MVP READY / Genie Agent Live' }).rag, 'FAIL');
  assert.equal(mvpOffered({ body: '0 of 1 MVP ready / 1 Genie Agent delivered / Genie Agent Live' }).rag, 'FAIL');
  assert.match(mvpOffered({ body: 'MVP READY / 1 Genie Agent and 1 Dashboard delivered / Genie Agent Live / Dashboard 0' }).cause, /not green: Dashboard/);
});
