// C47-CUJ-C-F19 (REQ-594j): the offline persona grader sent temperature 0, which current chat models refuse with HTTP 400, and its error dropped
// the response text. The body must carry only what those endpoints accept, and an HTTP error must say why (truncated, token masked).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'scripts', 'value_persona_grade.mjs')).href);

test('the grader request body carries no temperature', async () => {
  const { gradeBody } = await load();
  const body = gradeBody({ business: 'Acme' });
  assert.ok(Array.isArray(body.messages) && body.messages.length === 2);
  assert.ok(!('temperature' in body), JSON.stringify(Object.keys(body)));
});

test('an HTTP error carries the truncated response text and never the token', async () => {
  const { call } = await load();
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 400, text: async () => `Model does not support the temperature parameter. tok-SECRET ${'x'.repeat(2000)}` });
  try {
    await assert.rejects(() => call('https://h', 'tok-SECRET', '/p', { method: 'POST' }), (e) => {
      assert.match(e.message, /HTTP 400/);
      assert.match(e.message, /does not support the temperature parameter/);
      assert.doesNotMatch(e.message, /tok-SECRET/);
      assert.ok(e.message.length < 600, String(e.message.length));
      return true;
    });
  } finally { globalThis.fetch = real; }
});

test('a reasoning model reply (reasoning block, then text) yields the JSON text, not an array', async () => {
  const { answerText } = await load();
  const out = { choices: [{ message: { content: [{ type: 'reasoning', summary: [{ type: 'summary_text', text: '' }] }, { type: 'text', text: '{"scores": {"story": 90}}' }] } }] };
  const text = answerText(out);
  assert.equal(typeof text, 'string');
  assert.deepEqual(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)), { scores: { story: 90 } });
  assert.equal(answerText({ choices: [{ message: { content: '{"a":1}' } }] }), '{"a":1}');
});
