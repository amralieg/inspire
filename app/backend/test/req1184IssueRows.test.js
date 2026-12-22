const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { unaudited, issueRows, auditedRoutes, sources } = require('../../scripts/app_token_route_issues');

test('REQ-1184 must-keep: the real source has no unaudited App-token route, so the script exits 0 and prints nothing', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', '..', 'scripts', 'app_token_route_issues.js')], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.deepEqual(unaudited(sources(), auditedRoutes()), []);
});

test('REQ-1184 must-fail: a new App-token route becomes a High issue row', () => {
  const planted = "app.get('/api/brand-new-read', requireToken, async (req, res) => { res.json(await list(await appOwnToken())); });";
  const routes = unaudited([planted], auditedRoutes());
  assert.deepEqual(routes, ['GET /api/brand-new-read']);
  assert.deepEqual(issueRows(routes), ['| GET /api/brand-new-read uses the App token and is not on the audited list | issue | High |']);
});
