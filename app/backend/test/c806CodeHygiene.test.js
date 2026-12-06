// REQ-806 T-806-03: Inspire never turns off TLS checking and never runs a shell with a string it built.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const walk = (d, ext, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'test', 'tests', 'fixtures'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, ext, out); else if (ext.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
};
const FILES = [...walk(path.join(APP, 'backend'), ['.js']), ...walk(path.join(APP, 'agent', 'agent'), ['.py']), ...walk(path.join(APP, 'installer'), ['.py'])];
const hits = (re) => FILES.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => (re.test(l) && !/^\s*(\/\/|#)/.test(l) ? `${path.relative(APP, f)}:${i + 1}` : null)).filter(Boolean));

test('T-806-03: no code disables TLS verification', () => {
  assert.deepEqual(hits(/rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|verify\s*=\s*False|CERT_NONE|_create_unverified_context/), []);
});

test('T-806-03: no shell string execution (exec, shell=True, os.system, eval)', () => {
  assert.deepEqual(hits(/\bchildProcess\.exec\(|\bexecSync\(|shell\s*=\s*True|\bos\.system\(|(^|[^.\w])eval\(/), []);
});
