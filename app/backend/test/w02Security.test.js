// REQ-806 W02: SE-1 (hostile names in backend SQL builders), SE-5 (path traversal forms), offline.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { listen } = require('./support/implementApp');
const A = require('../lib/assetTypes');
const W = require('../lib/workspacePaths');
const I = require('../lib/inspireImplement');
const { splitInspireDatabase, stepsStatement } = require('../lib/sqlInputs');
const { quotedIdent, createPlaceSql } = require('../../frontend/src/lib/tableName.js');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const HOSTILE = ['a`b', 'a`;DROP TABLE x;--', "x'y", 'a\\', '<script>alert(1)</script>', '‮evil', 'café'.repeat(80), 'a b', "', 1) --", 'a`--', '\u0000x', 'x\ny'];
// What is left of a statement once every backtick identifier (doubled backticks are escapes) and quoted literal is removed.
const outside = (sql) => sql.replace(/`(?:[^`]|``)*`/g, '').replace(/'(?:[^'\\]|\\.|'')*'/g, "''");
const stmt = (r) => (typeof r === 'string' ? r : r.sql);

test('SE-1: the identifier quoter keeps every hostile name inside one identifier', () => {
  for (const name of HOSTILE) {
    assert.equal(outside(quotedIdent(name)), '', JSON.stringify(name));
    assert.equal(outside(createPlaceSql(name, name)), 'CREATE SCHEMA IF NOT EXISTS .', JSON.stringify(name));
  }
});

test('SE-1: a result table with a backtick inside a part is refused, so no stored name reaches a statement as a broken identifier (must-exclude)', () => {
  for (const bad of ['a`b.c.d', 'a.b`--.d', 'a.b.c`d', '`a`b`.c.d']) {
    assert.match(I.resultTableNameError(bad), /must be catalog\.schema\.table/, bad);
  }
});

test('SE-1: a result table written with wrapping backticks, or plain, is still accepted (must-keep)', () => {
  for (const good of ['main.inspire.out_tbl', '`main`.`inspire`.`out-tbl`', 'a_1.b-2.c3']) assert.equal(I.resultTableNameError(good), '', good);
});

test('SE-1: every table statement builder refuses a hostile name or leaves it inside a quoted identifier (must-exclude)', () => {
  const builders = ['tableTypeStatement', 'columnsStatement', 'primaryKeysStatement', 'tableProbeStatement', 'outputAccessStatement', 'tableSwapStatement', 'quoteTable'];
  for (const fn of builders) {
    for (const name of HOSTILE) {
      for (const full of [`${name}.sch.tbl`, `cat.${name}.tbl`, `cat.sch.${name}`]) {
        let got;
        try { got = I[fn](full); } catch (err) { assert.ok(err instanceof Error); continue; }
        assert.doesNotMatch(outside(stmt(got)), /DROP|--[^'`]*$|<script/i, `${fn}(${JSON.stringify(full)}) = ${stmt(got)}`);
      }
    }
  }
});

test('SE-1: the inspire database split refuses a backtick or control character in either part (must-exclude)', () => {
  for (const bad of ['a`b.sch', 'cat.s`ch', 'ca\u0000t.sch', 'a.b.c', '.sch']) assert.equal(splitInspireDatabase(bad), null, JSON.stringify(bad));
  assert.deepEqual(splitInspireDatabase(' main.inspire '), { catalog: 'main', schema: 'inspire' });
});

test('SE-1: a hostile session id or step filter stays inside a string literal', () => {
  for (const name of HOSTILE) {
    const sql = stmt(stepsStatement('`c`.`s`.`__inspire_step`', 7, '2026-01-01 00:00:00', undefined, { stage: name, forms: [name] }));
    assert.equal(outside(sql).includes('DROP'), false, JSON.stringify(name));
    assert.doesNotMatch(outside(sql), /<script|--/, JSON.stringify(name));
  }
});

const NONOWNER = 'nonowner@example.com';
const PATH_FORMS = ['/Workspace/Users/x/%2e%2e/y', '/Workspace/Users/x/..%2fy', '/Workspace/Users/x/..\\y', '/Workspace/./x', '/Workspace/x/..', '..', '/..',
  '/Volumes/main/s/v/..', '/Volumes/main/s/v/a/../../../etc', 'file:///etc/passwd', '//etc/passwd/..', '/Workspace/x/‥/y'];

test('SE-5: the shared path rule refuses every dot-segment form, raw or decoded, and keeps ordinary names (must-exclude / must-keep)', () => {
  for (const raw of ['/a/../b', '/a/./b', '/a/..', '/..', '/a/b/..', '..', 'a/b']) assert.notEqual(W.workspacePathProblem('path', raw), '', raw);
  for (const raw of ['/Workspace/Users/x/a.b', '/Volumes/main/s/v/..hidden', '/Shared/my..file', '/Workspace/Users/x/.config/a']) assert.equal(W.workspacePathProblem('path', raw), '', raw);
  for (const v of [undefined, null, '', '   ', 5, ['/a'], { a: 1 }]) assert.notEqual(W.workspacePathProblem('path', v), '');
});

test('SE-5: a path inside the files API URL cannot change its folder (? # %2f and dots stay encoded)', () => {
  const url = W.fsApiPath('files', '/Volumes/main/s/v/a?b#c%2f..d/e f');
  assert.equal(url, '/api/2.0/fs/files/Volumes/main/s/v/a%3Fb%23c%252f..d/e%20f');
  assert.ok(!/[?#]/.test(url) && !/\/\.\.?(\/|$)/.test(url));
});

test('SE-5: list, export and status never reach the workspace with a dot-segment path, whatever the encoding (must-exclude)', async () => {
  for (const route of ['/api/workspace/list', '/api/workspace/export', '/api/workspace/status']) {
    for (const bad of PATH_FORMS.filter((p) => W.workspacePathProblem('path', p))) {
      S.reset({});
      const got = await S.request('GET', `${route}?path=${encodeURIComponent(bad)}`, { person: NONOWNER });
      assert.equal(got.status, 400, `${route} ${bad}: ${got.text}`);
      assert.deepEqual(S.state.calls.filter((c) => c.category === 'action'), [], `${route} ${bad} called nothing`);
    }
  }
});

test('SE-5: a path that holds an encoded dot segment as a literal name reaches the files API only as encoded text (must-keep)', async () => {
  const sneaky = '/Volumes/main/inspire/vol/out/%2e%2e/%2e%2e/secret';
  for (const route of ['/api/workspace/list', '/api/workspace/export']) {
    S.reset({});
    await S.request('GET', `${route}?path=${encodeURIComponent(sneaky)}`, { person: NONOWNER });
    for (const c of S.state.calls.filter((x) => x.category === 'action' && /\/api\/2\.0\/fs\//.test(x.path))) {
      assert.ok(!/\/\.\.(\/|$)|\/%2e%2e(\/|$)/i.test(c.path.replace(/%252e/gi, '')), `${route}: ${c.path}`);
    }
  }
});

function rawGet(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request({ host: u.hostname, port: u.port, path: url.slice(u.origin.length), method: 'GET', headers: { 'accept-encoding': 'gzip' } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('SE-5: the static file route never serves a file outside its folder for any encoded form (must-exclude)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-w02-'));
  const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-w02-out-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<p>ok</p>');
  fs.writeFileSync(path.join(dir, 'assets', 'a.js'), 'inside');
  fs.writeFileSync(path.join(outsideDir, 'secret.js'), 'TOPSECRET'.repeat(600));
  const app = express();
  app.use(A.compressedStatic(dir));
  app.use(express.static(dir, { setHeaders: A.staticHeaders }));
  const srv = await listen(app);
  const base = path.basename(outsideDir);
  try {
    const ok = await rawGet(`${srv.url}/assets/a.js`);
    assert.equal(ok.body, 'inside');
    const probes = [`/../${base}/secret.js`, `/..%2f${base}%2fsecret.js`, `/%2e%2e/${base}/secret.js`, `/%252e%252e/${base}/secret.js`, `/..%5c${base}%5csecret.js`,
      `/assets/..%2f..%2f${base}%2fsecret.js`, `/assets/%2e%2e%2f%2e%2e%2f${base}%2fsecret.js`, '/%00', '/assets/a.js%00.png', `/assets/..;/..;/${base}/secret.js`,
      `/${path.relative(dir, path.join(outsideDir, 'secret.js'))}`, '/%c0%ae%c0%ae/secret.js', '/assets/%2e%2e%2f..%2f..%2fetc/passwd'];
    for (const probe of probes) {
      const r = await rawGet(`${srv.url}${probe}`);
      assert.ok(!r.body.includes('TOPSECRET') && !r.body.includes('root:'), probe);
      assert.ok(r.status !== 200 || r.body === '<p>ok</p>' || r.body === 'inside', `${probe} -> ${r.status}`);
    }
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});
