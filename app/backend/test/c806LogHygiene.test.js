// REQ-806 T-806-01/02: users can trust that no credential or token-endpoint reply reaches the App log.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FILES = [path.join(ROOT, 'server.js'), ...['lib', '.'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).map((f) => path.join(ROOT, d, f)))];
const SRC = [...new Set(FILES)].filter((f) => fs.statSync(f).isFile()).map((f) => ({ f: path.basename(f), lines: fs.readFileSync(f, 'utf8').split('\n') }));

test('T-806-01: a failed OAuth token request logs its status, never the reply body', () => {
  const bad = [];
  for (const { f, lines } of SRC) lines.forEach((l, i) => {
    if (!/oidc\/v1\/token|oauth2\/v2\.0\/token/.test(l)) return;
    lines.slice(i, i + 30).forEach((w, j) => { if (/console\.(log|error|warn)\(/.test(w) && /errText|\.text\(\)|await resp\.json|body/.test(w.replace(/\/\/.*$/, ''))) bad.push(`${f}:${i + j + 1}`); });
  });
  assert.deepEqual(bad, [], `token endpoint reply echoed to the log at ${bad.join(', ')}`);
});

test('T-806-02: no console line prints a token, secret, password or Authorization value', () => {
  const bad = [];
  for (const { f, lines } of SRC) lines.forEach((l, i) => {
    if (!/console\.(log|error|warn|info)\(/.test(l)) return;
    for (const m of l.matchAll(/\$\{([^}]*)\}/g)) {
      const e = m[1];
      if (/(token|secret|password|authorization|bearer|cookie)/i.test(e) && !/^\s*!!|\.length|\?\s|\bhas\w*\(|=== |!== /.test(e)) bad.push(`${f}:${i + 1}`);
    }
  });
  assert.deepEqual(bad, [], `credential value interpolated in a log line at ${bad.join(', ')}`);
});
