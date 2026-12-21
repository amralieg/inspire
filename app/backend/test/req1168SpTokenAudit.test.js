// REQ-1168: the SP-token audit allowlist (req593a_identity) matches the code. The money routes read as the person (req.dbToken), so they are not on the App-token list.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const routes = fs.readFileSync(path.join(__dirname, '..', 'implementRoutes.js'), 'utf8');
const audit = fs.readFileSync(path.join(__dirname, 'req593a_identity.test.js'), 'utf8');

test('REQ-1168: each money route reads with the person token and uses no App token helper', () => {
  for (const route of ['rate-sample', 'currency-rates', 'value-preview']) {
    const at = routes.indexOf(`app.post('/api/money/${route}'`);
    assert.ok(at > 0, route);
    const body = routes.slice(at, routes.indexOf('\n  });', at));
    assert.match(body, /const token = req\.dbToken;/, route);
    assert.doesNotMatch(body, /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN)\b/, route);
    assert.ok(!audit.includes(`'POST /api/money/${route}'`), `${route} is still on the App-token list`);
  }
});

test('REQ-1168: the model endpoint list read is a named App-token reason of the audit', () => {
  assert.match(audit, /model:[^\n]*\n?[^\n]*chatModelListOf/);
});
