const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOTS = [
  path.join(__dirname),
  path.join(__dirname, '..', '..', 'agent', 'agent', 'app_shell', 'web', 'test'),
  path.join(__dirname, '..', '..', 'frontend', 'test'),
  path.join(__dirname, '..', '..', 'installer', 'test'),
];
const SERVER = /(?:const|let|var)\s+(\w+)\s*=\s*(?:await\s+)?(?:new Promise[^;]*?)?(?:http\.createServer|net\.createServer|createServer|\w+\.listen|spawn)\(|^\s*(\w+)\s*=\s*(?:await\s+)?(?:http\.createServer|createServer|spawn)\(/gm;

function files(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : files(p);
    return /\.(js|mjs)$/.test(e.name) ? [p] : [];
  });
}

function unclosed(text) {
  const out = [];
  for (const m of text.matchAll(SERVER)) {
    const name = m[1] || m[2];
    const names = [name, ...[...text.matchAll(new RegExp(`(\\w+)\\s*=\\s*${name}\\s*;|(\\w+)\\s*:\\s*${name}\\b`, 'g'))].map((a) => a[1] || a[2])];
    if (!names.some((n) => new RegExp(`\\b${n}\\.(close|kill|stop|destroy)\\(|\\b${n}\\)\\.close|stopAll`).test(text))) out.push(name);
  }
  return out;
}

test('a test file that starts a server and never closes it is found', () => {
  assert.deepEqual(unclosed("const s = http.createServer(h);\nawait new Promise((r) => s.listen(0, r));"), ['s']);
  assert.deepEqual(unclosed("const s = http.createServer(h);\nfinally { await new Promise((r) => s.close(r)); }"), []);
});

test('every server or child a test starts is closed or killed in a hook or finally', () => {
  const bad = ROOTS.flatMap(files).filter((f) => f !== __filename).flatMap((f) => unclosed(fs.readFileSync(f, 'utf8')).map((n) => `${path.relative(ROOTS[0], f)}:${n}`));
  assert.deepEqual(bad, []);
});
