const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { askJson } = require('../lib/scopeDomains');
const { readTranslations } = require('../lib/docTranslate');

const dom = (name) => JSON.stringify({ domains: [{ name, closest: '', subdomains: [{ name: 'Two Words', tables: [1] }] }] });
const deps = (content) => ({ chatModel: async () => ({ got: { ok: true, data: { choices: [{ message: { content } }] } } }) });

test('REQ-1413: domains/propose reads the last object of a self-correcting reply, not a 502 (must-fail on the base)', async () => {
  const content = `${dom('Draft')}\n\nWait, a { brace in prose }; corrected:\n\n${dom('Final')}`;
  const out = await askJson(deps(content), {}, [], 100, 'domains', 'domains');
  assert.equal(out.domains[0].name, 'Final');
});

test('REQ-1413: the translation reader takes the fullest of several objects with prose braces between them', () => {
  const content = `{"a":"one"}\n\nhmm { not json } again:\n\n{"a":"one","b":"two"}`;
  assert.deepEqual(readTranslations(content, ['a', 'b']), { a: 'one', b: 'two' });
});

test('REQ-1413: a reply with no domains object is still the 502 (must-keep)', async () => {
  await assert.rejects(askJson(deps('Sorry, { not json } here.'), {}, [], 100, 'domains', 'domains'), (e) => e.status === 502 || e.code === 502 || /502/.test(String(e.status || e.message)));
});

test('REQ-1413: one shared reader: the three routes import modelJson and none keeps its own brace scanner', () => {
  const lib = path.join(__dirname, '..', 'lib');
  for (const f of ['docTranslate.js', 'scopeDomains.js', 'wizPlanRoutes.js']) {
    const src = fs.readFileSync(path.join(lib, f), 'utf8');
    assert.match(src, /require\('\.\/modelJson'\)/, f);
    assert.doesNotMatch(src, /lastIndexOf\('\}'\)/, f);
  }
});
