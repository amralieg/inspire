const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

test('D-COPYNAME: a copied sample is named <schema>__<table>', () => {
  assert.equal(I.sampleCopyTarget('main.out.results', 'samples.bakehouse.sales'), 'main.out.bakehouse__sales');
  assert.equal(I.sampleCopyTarget('main.out.results', 'samples.x.a_b'), 'main.out.x__a_b');
});

test('D-COPYNAME: two samples that map to one copy name are refused naming both', () => {
  const msg = I.sampleCopyCollision('main.out.results', ['samples.x_.b', 'samples.x._b']);
  assert.match(msg, /samples\.x_\.b/);
  assert.match(msg, /samples\.x\._b/);
  assert.match(msg, /main\.out\.x___b/);
  assert.equal(I.sampleCopyCollision('main.out.results', ['samples.x.a_b', 'samples.x_a.b']), '');
});
