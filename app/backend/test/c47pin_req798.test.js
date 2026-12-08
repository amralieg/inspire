// REQ-798 (c47 pin): the access-request link is the Catalog Explorer page with activeTab=permissions appended (joined with ? or &),
// and the steps tell the person to click Request permission there.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');
const { requestFormLink, otherRequestLinks, requestStepLines } = require('../../frontend/src/lib/accessRequestText.js');

test('REQ-798: the backend Explorer URL ends with activeTab=permissions', () => {
  assert.equal(AR.explorerUrl('h.example.com', { type: 'TABLE', full_name: 'main.s.orders' }), 'https://h.example.com/explore/data/main/s/orders?activeTab=permissions');
});

test('REQ-798: the form link appends activeTab=permissions with ? or &, once', () => {
  const url = (u) => requestFormLink([{ full_name: 'main.s', url: u }]).url;
  assert.equal(url('https://h/explore/data/main/s'), 'https://h/explore/data/main/s?activeTab=permissions');
  assert.equal(url('https://h/explore/data/main/s?o=1'), 'https://h/explore/data/main/s?o=1&activeTab=permissions');
  assert.equal(url('https://h/explore/data/main/s?activeTab=permissions'), 'https://h/explore/data/main/s?activeTab=permissions');
  assert.equal(otherRequestLinks([{ url: 'https://h/a' }, { url: 'https://h/b' }])[0].url, 'https://h/b?activeTab=permissions');
});

test('REQ-798: the steps ask the person to click Request permission', () => {
  assert.ok(requestStepLines('main.s').some((l) => /click Request permission/.test(l)));
});
