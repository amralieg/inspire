const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const lib = path.resolve(__dirname, '../lib');
const body = { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.bills' }] };
const obj = (name) => JSON.stringify({ domains: [{ name, subdomains: [{ name: 'Order Flow', tables: [1, 2] }] }] });
const reply = `${obj('Draft')}\n\nWait, corrected:\n\n${obj('Sales')}`;
const deps = { chatModel: async () => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: reply } }] } } }) };

function plantedCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req1383-'));
  fs.writeFileSync(path.join(dir, 'firstToLast.js'), "exports.lastJsonObject = (s) => { try { return JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch { return null; } };");
  const src = fs.readFileSync(path.join(lib, 'scopeDomains.js'), 'utf8')
    .replace("require('./modelJson')", `require(${JSON.stringify(path.join(dir, 'firstToLast.js'))})`)
    .replace(/require\('\.\/(\w+)'\)/g, (m, n) => `require(${JSON.stringify(path.join(lib, n))})`)
    .replace(/require\('\.\.\/\.\.\/shared\/domainRules\.mjs'\)/, `require(${JSON.stringify(path.resolve(lib, '../../shared/domainRules.mjs'))})`);
  const file = path.join(dir, 'scopeDomainsPlanted.js');
  fs.writeFileSync(file, src);
  return file;
}

test('REQ-1383 must-fail: a planted first-to-last slice turns a self-correcting reply into a 502', async () => {
  const planted = require(plantedCopy());
  await assert.rejects(planted.propose(deps, { body }), (e) => e.status === 502);
});

test('REQ-1383 must-keep: the real module answers the same reply with the last object', async () => {
  const { domains } = await require('../lib/scopeDomains').propose(deps, { body });
  assert.equal(domains[0].name, 'Sales');
});
