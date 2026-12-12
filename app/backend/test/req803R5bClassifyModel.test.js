// REQ-803 R5b (D-C50-11): classify picks a small fast model by what the endpoint SERVES, and sends reasoning_effort "low" only to reasoning families.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chatByRank } = require('../lib/modelAccess');

const ep = (name, model) => ({ name, task: 'llm/v1/chat', state: { ready: 'READY' }, config: { served_entities: [{ name: model, foundation_model: { name: model } }] } });
const ASTRA = ep('slot-one', 'gpt-6-astra');
const SOL = ep('slot-two', 'gpt-6-sol');
const FLASH = ep('slot-three', 'gemini-3-5-flash');
const MINI = ep('slot-four', 'gpt-9-mini');
const NAMES = ['slot-one', 'slot-two', 'slot-three', 'slot-four'];

function fake(endpoints, answer = () => ({ ok: true, status: 200, data: {} })) {
  const posts = [];
  const call = async (method, p, body) => {
    if (method === 'GET') return { ok: true, status: 200, data: { endpoints } };
    posts.push({ name: decodeURIComponent(p.split('/')[2]), body });
    return answer(posts[posts.length - 1], posts.length);
  };
  return { call, posts };
}
const run = (f, opts) => chatByRank(f.call, [{ role: 'user', content: 'x' }], 50, 3, opts);

test('(a) a fast-family endpoint listed after a reasoning one is chosen for classify, list order among fast ones', async () => {
  const f = fake([ASTRA, SOL, FLASH, MINI]);
  assert.equal((await run(f, { fast: true })).endpoint, 'slot-three');
});

test('(b) with no fast family the choice equals today\'s first-ready', async () => {
  const f = fake([ASTRA, SOL]);
  const fastOpt = (await run(f, { fast: true })).endpoint;
  const old = (await run(fake([ASTRA, SOL]))).endpoint;
  assert.equal(fastOpt, 'slot-one');
  assert.equal(old, fastOpt);
  assert.equal((await run(fake([SOL, FLASH]))).endpoint, 'slot-two', 'no ranking without the classify option');
});

test('(c) reasoning_effort low goes only to a reasoning-family model', async () => {
  const r = fake([ASTRA]);
  await run(r, { fast: true });
  assert.equal(r.posts[0].body.reasoning_effort, 'low');
  const n = fake([SOL, FLASH]);
  await run(n, { fast: true });
  assert.equal(n.posts[0].name, 'slot-three');
  assert.equal('reasoning_effort' in n.posts[0].body, false);
  const s = fake([{ ...SOL, name: 'slot-sol' }]);
  await run(s, { fast: true });
  assert.equal('reasoning_effort' in s.posts[0].body, false);
});

test('(d) a 400 naming reasoning_effort retries once without it and the next request sends none', async () => {
  const e = { ...ASTRA, name: 'slot-refuses' };
  const f = fake([e], (post) => ('reasoning_effort' in post.body ? { ok: false, status: 400, data: { message: 'Unknown field reasoning_effort' } } : { ok: true, status: 200, data: {} }));
  const got = await run(f, { fast: true });
  assert.equal(got.endpoint, 'slot-refuses');
  assert.equal(f.posts.length, 2);
  assert.equal('reasoning_effort' in f.posts[1].body, false);
  await run(f, { fast: true });
  assert.equal(f.posts.length, 3);
  assert.equal('reasoning_effort' in f.posts[2].body, false);
});

test('a 400 that does not name the field is not retried', async () => {
  const e = { ...ASTRA, name: 'slot-other400' };
  const f = fake([e], () => ({ ok: false, status: 400, data: { message: 'bad prompt' } }));
  await run(f, { fast: true });
  assert.equal(f.posts.length, 1);
});

test('(e) no endpoint name appears in the ranking code', () => {
  const src = fs.readFileSync(path.join(__dirname, '../lib/modelAccess.js'), 'utf8');
  const a = src.indexOf('REQ-803 R5b');
  const code = src.slice(a, src.indexOf('async function appChatModels')) + src.slice(src.indexOf('async function invokeWithEffort'), src.indexOf('module.exports'));
  for (const n of [...NAMES, 'slot-refuses', 'slot-sol', 'databricks-gpt-6-astra', 'databricks-gemini-3-5-flash', 'databricks-glm-5-3-flash', 'deepseek_v4_test']) assert.equal(code.includes(n), false, n);
});
