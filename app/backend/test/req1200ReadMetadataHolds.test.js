const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement.js');

const T = { catalog: 'main', schema: 's', table: 'orders' };
const row = (level, privilege) => ({ level, privilege, principal: 'sp-app', mine: 'true', me: 'sp-app' });

test('REQ-1200 REQ-1201: ALL PRIVILEGES and OWNER do not count as holding READ METADATA', () => {
  const rows = [row('catalog', 'OWNER'), row('table', 'ALL PRIVILEGES')];
  const { holds } = I.schemaAccess(rows, T);
  assert.equal(holds(['table'], 'READ METADATA'), false);
});

test('REQ-1200 REQ-1201: READ METADATA held counts, and ALL PRIVILEGES still covers SELECT', () => {
  const rows = [row('catalog', 'OWNER'), row('table', 'READ METADATA'), row('table', 'ALL PRIVILEGES')];
  const { holds } = I.schemaAccess(rows, T);
  assert.equal(holds(['table'], 'READ METADATA'), true);
  assert.equal(holds(['table'], 'SELECT'), true);
});
