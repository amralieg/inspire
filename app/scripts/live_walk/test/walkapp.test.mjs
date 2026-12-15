import test from 'node:test'; import assert from 'node:assert/strict';
import { normalizeApp } from '../walkapp.mjs';
test('an https App URL is kept, trailing slash dropped', () => {
  assert.equal(normalizeApp('https://a-1.12.azure.databricksapps.com/'), 'https://a-1.12.azure.databricksapps.com');
});
test('an unset value stays empty so launch() reports the missing env', () => { assert.equal(normalizeApp(''), ''); assert.equal(normalizeApp(undefined), ''); });
test('a bare App name is rejected with the fix named', () => {
  assert.throws(() => normalizeApp('inspire-c81-walkwiz9'), /must be the App https URL/);
});
test('a non-https URL is rejected', () => { assert.throws(() => normalizeApp('http://x.example.com'), /https URL/); });
