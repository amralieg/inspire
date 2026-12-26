// REQ-478: what a business user reads when a new App cannot read its result table names no principal, privilege or app id,
// and the way out is a result table in a schema Inspire manages (planted bad text is caught; the real text passes).
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../lib/inspireImplement');

// The real lib source with one edit, loaded as its own module (relative requires still resolve); the real module is left as it is.
function loadMutated(edit) {
  const file = require.resolve('../lib/inspireImplement');
  const text = edit(fs.readFileSync(file, 'utf8'));
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(text, file);
  return m.exports;
}

const BANNED = [/service principal/i, /\bSP\b/, /GRANT /, /MANAGE/, /USE (CATALOG|SCHEMA)/, /CREATE TABLE/, /app-[a-z0-9]{4,}/];
const banned = (text) => BANNED.filter((re) => re.test(text)).map(String);
const CASES = {
  catalog: [{ level: 'catalog', privilege: 'USE CATALOG', object: '`main`', owner: '' }],
  schema: [{ level: 'schema', privilege: 'USE SCHEMA', object: '`main`.`s`', owner: 'a@b.c' }],
  mixed: [{ level: 'schema', privilege: 'USE SCHEMA', object: '`main`.`s`', owner: 'a@b.c' }, { level: 'table', privilege: 'SELECT', object: '`main`.`s`.`t`', owner: 'a@b.c' }],
};

test('REQ-478 must-fail: the checker catches planted principal, privilege and app-id wording', () => {
  assert.ok(banned('the service principal app-abc12345 needs USE SCHEMA, run GRANT USE SCHEMA').length >= 3);
});

test('REQ-478 must-fail: the checker catches principal, privilege and app-id wording in the output of a mutated appAccessMessage', () => {
  const planted = loadMutated((src) => {
    const edited = src.replace('a new App could not read the result table: it needs ${one ?', 'the service principal app-abc12345 needs USE SCHEMA, run GRANT USE SCHEMA: it needs ${one ?');
    assert.notEqual(edited, src, 'the mutant was planted');
    return edited;
  });
  const text = planted.appAccessMessage('main.s.t', CASES.schema);
  assert.ok(banned(text).length >= 3, `the guard names the banned wording: ${text}`);
  assert.deepEqual(banned(I.appAccessMessage('main.s.t', CASES.schema)), [], 'the real function still passes');
});

test('REQ-478 must-keep: every access message for a new App names no principal, privilege or app id and still says what to do', () => {
  for (const [name, gaps] of Object.entries(CASES)) {
    const text = I.appAccessMessage('main.s.t', gaps);
    assert.deepEqual(banned(text), [], `${name}: ${text}`);
    assert.match(text, /Ask your/, `${name} says who to ask`);
  }
});
