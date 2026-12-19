import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokenExpiredProblem } from '../tokenExpiry.mjs';
test('a login redirect is a token-expiry problem, an App route is not', () => {
  assert.match(tokenExpiredProblem('https://w.example.net/login.html?next_url=%2Foidc'), /token expired/);
  assert.match(tokenExpiredProblem('https://w.example.net/oidc/oauth2/v2.0/authorize?x=1'), /token expired/);
  assert.equal(tokenExpiredProblem('https://app.example.net/#/monitor/1'), '');
});
test('the journey review wait loop stops on a login redirect instead of polling it for 95 min', () => {
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.match(src, /tokenExpiredProblem\(page\.url\(\)\)/);
});
