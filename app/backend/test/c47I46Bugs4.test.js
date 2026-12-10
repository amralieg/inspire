// C47-CUJ-A-L-DOM (REQ-604, walk A20/A25/A40): domains/propose answers 502 "The model did not return domains" and the unparsable reply is logged.
const test = require('node:test');
const assert = require('node:assert/strict');
const { propose } = require('../lib/scopeDomains');

const tables = ['c.s.a', 'c.s.b'].map((name) => ({ name }));

test('C47-CUJ-A-L-DOM: a model reply that is not domains is a 502 that is logged with the start of the reply', async () => {
  const lines = [];
  const orig = console.warn;
  console.warn = (...a) => lines.push(a.join(' '));
  try {
    const chatModel = async () => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: 'Sorry, no domains today' } }] } } });
    await assert.rejects(propose({ chatModel }, { body: { business_name: 'Example Co', tables } }),
      (err) => err.status === 502 && err.message === 'The model did not return domains. Try again.');
  } finally { console.warn = orig; }
  assert.equal(lines.length, 1);
  assert.match(lines[0], /unparsable model reply: Sorry, no domains today/);
});
