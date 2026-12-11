// REQ-798 (c60 ft07a): "append activeTab=permissions to the URL and ask the user to click Request Permission".
// Every securable type's request link opens the Permissions tab, a URL with a query gets "&" (never a second "?"), and the steps end on the click.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');
const { requestFormLink, otherRequestLinks, requestStepLines } = require('../../frontend/src/lib/accessRequestText.js');

const TAB = /[?&]activeTab=permissions$/;
const count = (s) => (s.match(/activeTab=permissions/g) || []).length;

test('REQ-798: every request link ends with activeTab=permissions, once, with ? or & as the URL needs', () => {
  for (const s of [{ type: 'CATALOG', full_name: 'main' }, { type: 'SCHEMA', full_name: 'main.s' }, { type: 'TABLE', full_name: 'main.s.t' }, { type: 'VOLUME', full_name: 'main.s.v' }]) {
    const backend = AR.explorerUrl('h.example.com', s);
    assert.match(backend, TAB, s.type);
    assert.equal(count(backend), 1, s.type);
    const link = requestFormLink([{ full_name: s.full_name, url: 'https://h.example.com/explore/data/x' }]).url;
    assert.equal(link, 'https://h.example.com/explore/data/x?activeTab=permissions', s.type);
  }
  const withQuery = requestFormLink([{ url: 'https://h/explore/data/x?o=1' }]).url;
  assert.equal(withQuery, 'https://h/explore/data/x?o=1&activeTab=permissions');
  assert.equal(withQuery.split('?').length, 2, 'one "?" only');
  assert.equal(count(requestFormLink([{ url: 'https://h/x?activeTab=permissions' }]).url), 1, 'not appended twice');
  for (const l of otherRequestLinks([{ url: 'https://h/a' }, { url: 'https://h/b' }, { url: 'https://h/c?o=1' }])) assert.match(l.url, TAB);
});

test('REQ-798: the steps tell the person to open the Permissions page, click Request permission, and come back', () => {
  const lines = requestStepLines('main.s');
  const i = lines.findIndex((l) => /click Request permission/.test(l));
  assert.ok(i > 0, 'a step says "click Request permission"');
  assert.match(lines[0], /Permissions (page|tab)/);
  assert.ok(lines.slice(0, i).some((l) => /main\.s/.test(l)), 'the securable is named before the click');
  assert.match(lines[lines.length - 1], /Try again/);
});
