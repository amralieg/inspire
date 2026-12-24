const test = require('node:test');
const assert = require('node:assert/strict');

const { inspireReleaseLabel, inspireReleaseDisplayLabel } = require('../lib/inspireJobParams');

test('the display label shows an already-published rc.10 and rc.11 in full, rc.9 and finals unchanged', () => {
  for (const tag of ['v1.6.2-rc.10', 'v1.6.2-rc.11', 'v1.6.2-rc.9', 'v1.6.2-rc.1', 'v1.6.2']) {
    assert.equal(inspireReleaseDisplayLabel({ INSPIRE_RELEASE_TAG: tag }), tag);
  }
});

test('the display label still falls back for anything that is not a release tag, and the validator keeps refusing rc.10', () => {
  for (const bad of ['', '1.6.2', 'v1.6.2-rc.12', 'v1.6.2-rc.2-dry', 'v1.6.10-rc.1', 'v1.6.2; rm -rf']) {
    assert.equal(inspireReleaseDisplayLabel({ INSPIRE_RELEASE_TAG: bad }), inspireReleaseLabel({}), JSON.stringify(bad));
  }
  assert.equal(inspireReleaseLabel({ INSPIRE_RELEASE_TAG: 'v1.6.2-rc.10' }), inspireReleaseLabel({}));
});

test('REQ-1567: /api/defaults reports the full installed tag for an rc.11 install and the shell shows it', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const defaults = server.slice(server.indexOf("app.get('/api/defaults'"));
  assert.match(defaults.slice(0, 6000), /releaseLabel:\s*inspireReleaseDisplayLabel\(\)/);
  const app = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'App.jsx'), 'utf8');
  assert.match(app, /defaults\.releaseLabel/);
  assert.equal(inspireReleaseDisplayLabel({ INSPIRE_RELEASE_TAG: 'v1.6.2-rc.11' }), 'v1.6.2-rc.11');
});
