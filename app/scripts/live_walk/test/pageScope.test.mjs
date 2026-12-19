import test from 'node:test'; import assert from 'node:assert/strict';
import { isForeignPage } from '../pageScope.mjs';
// REQ-1146: errors from the workspace UI page opened by --dash/--genie (another host, CORS on its asset host in the headless browser) never turn a generated-App row red; the App's own page errors still do.
test('REQ-1146 walk scope: a workspace page is foreign, the App page and about:blank are not', () => {
  const app = 'inspire-x.example.com';
  assert.equal(isForeignPage('https://ws.example.com/dashboardsv3/abc/published', app), true);
  assert.equal(isForeignPage(`https://${app}/#/home`, app), false);
  assert.equal(isForeignPage('about:blank', app), false);
  assert.equal(isForeignPage('', app), false);
});
