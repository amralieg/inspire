const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const H = require('../lib/hostedRun');
const { HOSTED_OWNER: OWNER, fakeWarehouse, shellFolder, workspaceOf } = require('./support/hostedShell');

const ROOT = '/Workspace/Users/someone/hosted/n01-u05-real/v1';
const OLD_ROOT = '/Workspace/Users/someone/hosted/n01-u05-old/v1';

function post(base, url, headers, body) {
  const { hostname, port } = new URL(base);
  return new Promise((resolve, reject) => {
    const req = http.request({ host: hostname, port, path: url, method: 'POST', headers }, (res) => {
      let text = '';
      res.on('data', (d) => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end(JSON.stringify(body));
  });
}

function get(base, url, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get(`${base}${url}`, { headers }, (res) => {
      let text = '';
      res.on('data', (d) => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    }).on('error', reject);
  });
}

const gone = (pid) => {
  try {
    process.kill(pid, 0);
    return false;
  } catch {
    return true;
  }
};

test('the real App shell from the bundled notebook runs as a page Inside go/inspire through the proxy, with the forwarded identity, and its process ends', async (t) => {
  const python = await H.pythonFor(process.env.PATH, process.cwd());
  if (!python) {
    t.skip(`no python3 or python on PATH imports ${H.HOSTED_PYTHON_MODULES.join(', ')}, so the real page cannot run on this machine`);
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hosted-shell-'));
  const warehouse = await fakeWarehouse(); // the viewer gate probes every table of `sources` (SEC-02 F1 fails closed without any)
  const { page, files } = shellFolder(ROOT, { settings: { sources: ['main.pricing.loss_trend'] } });
  const hosted = H.createHostedRun({
    files: () => workspaceOf(files),
    tmpRoot: tmp,
    env: { PATH: process.env.PATH, HOME: os.homedir(), LANG: 'C.UTF-8', DATABRICKS_HOST: warehouse.url,
      DATABRICKS_CLIENT_ID: 'never-given', DATABRICKS_CLIENT_SECRET: 'never-given', DATABRICKS_TOKEN: 'never-given' },
    pickPython: async () => python,
  });
  const app = express();
  app.all('/run/:id/{*rest}', (req, _res, next) => { req.dbHost = warehouse.url; req.dbToken = 'sp-token'; next(); }, hosted.proxy);
  const server = await new Promise((resolve) => { const s = app.listen(0, HOST, () => resolve(s)); });
  const base = `http://${HOST}:${server.address().port}`;
  const record = { id: 'n01-u05-real', source: ROOT, version: 1, warehouse_id: 'wh2', page: page.id, published_at: '2026-10-31T05:00:00Z' };
  const viewer = { 'x-forwarded-access-token': 'fake-user-token', 'x-forwarded-email': OWNER, 'x-forwarded-preferred-username': 'Owner' };
  let pid = null;
  try {
    hosted.setListed([{ kind: 'inspire', id: record.id, hosted: record, owners: [OWNER] }], { key: 'db' });
    const health = await get(base, `/run/${record.id}/health`, viewer);
    assert.equal(health.status, 200, `${health.text}\n${hosted.stateOf(record.id, { owner: true }).stderr?.join('\n') || ''}`);
    assert.deepEqual(JSON.parse(health.text), { ok: true, pages: 1 });
    assert.equal(health.headers['content-security-policy'], H.hostedCsp(`http://${HOST}:${server.address().port}`, record.id));
    assert.equal(health.headers['x-content-type-options'], 'nosniff');
    pid = hosted.runs.get(record.id).child.pid;
    const info = await get(base, `/run/${record.id}/api/app`, viewer);
    assert.equal(info.status, 200, info.text);
    const appInfo = JSON.parse(info.text);
    assert.deepEqual([appInfo.auth, appInfo.user.email, appInfo.user.name, appInfo.pages.map((p) => p.id)], ['user', OWNER, 'Owner', [page.id]],
      'the shell reads the forwarded identity, so it reads data as the viewer');
    const index = await get(base, `/run/${record.id}/`, viewer);
    assert.equal(index.status, 200);
    assert.match(index.text, /<script type="module" crossorigin src="\.\/assets\/app\.js"><\/script>/, 'relative asset links, so the page works under /run/<id>/');
    const asset = await get(base, `/run/${record.id}/assets/app.js`, viewer);
    assert.equal(asset.status, 200);
    const refused = await get(base, `/run/${record.id}/api/app`, { 'x-forwarded-email': OWNER });
    assert.deepEqual([refused.status, refused.text], [401, H.HOSTED_NO_TOKEN], 'no forwarded token never reaches the page');
    assert.equal(appInfo.alerting.on, false, 'the real page sends no alerts of its own, since it has no service principal');
    hosted.useAlerts(async (_req, held, step) => ({ step, page: held.record.page }));
    const patched = JSON.parse((await get(base, `/run/${record.id}/api/app`, viewer)).text);
    assert.deepEqual([patched.alerting, patched.options.alerts, patched.auth, patched.user.email], [{ on: true, reason: '' }, true, 'user', OWNER],
      'go/inspire turns the Alerts view of the real page on and keeps the rest of its answer');
    const alerts = await get(base, `/run/${record.id}/api/alerts?page=${page.id}`, viewer);
    assert.deepEqual([alerts.status, JSON.parse(alerts.text)], [200, { step: 'listing', page: page.id }]);
    assert.equal(hosted.stateOf(record.id).state, 'ready');
  } finally {
    hosted.stopAll();
    for (let i = 0; pid && i < 100 && !gone(pid); i += 1) await new Promise((r) => setTimeout(r, 50));
    await new Promise((resolve) => server.close(resolve));
    await warehouse.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  assert.ok(pid && gone(pid), 'the page process ended when go/inspire stopped it');
});

// REQ-418 (D-SL-10B, lane ruling 2): a page inside Inspire reads as the App, so the shell checks the record with Inspire's own token; the viewer is the actor.
test('a decision on a real page Inside go/inspire reaches the page\'s own shell, which checks the record is readable before go/inspire writes anything', async (t) => {
  const python = await H.pythonFor(process.env.PATH, process.cwd(), async () => true);
  if (!python) {
    t.skip('no python3 or python on PATH, so the decision step cannot run on this machine');
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hosted-decide-'));
  const warehouse = await fakeWarehouse();
  const table = 'main.pricing.loss_desk_out';
  const built = shellFolder(ROOT, { settings: { host: 'inspire', sources: [table], options: { modify: false, replace_edits: false, decisions: true } }, page: { result_table: table } });
  const old = shellFolder(OLD_ROOT, { settings: { host: 'inspire', sources: [table], options: { modify: false, replace_edits: false, decisions: true } }, page: { result_table: table } });
  old.files[`${OLD_ROOT}/shell_core.py`] = Buffer.from('BUILT_BEFORE = True\n');
  const hosted = H.createHostedRun({
    files: () => workspaceOf({ ...built.files, ...old.files }),
    tmpRoot: tmp,
    env: { PATH: process.env.PATH, HOME: os.homedir(), LANG: 'C.UTF-8', DATABRICKS_HOST: warehouse.url, DATABRICKS_TOKEN: 'never-given' },
    pickPython: async () => python,
  });
  let named = 'main.pricing.other_out';
  hosted.useDecisions(async () => ({ result_table: named, writer: { token: 'inspire-own-token', warehouse: 'wh1' } }));
  const app = express();
  app.all('/run/:id/{*rest}', (req, _res, next) => { req.dbHost = warehouse.url; req.dbToken = 'user-token'; next(); }, hosted.proxy);
  const server = await new Promise((resolve) => { const s = app.listen(0, HOST, () => resolve(s)); });
  const base = `http://${HOST}:${server.address().port}`;
  const record = { id: 'n01-u05-real', source: ROOT, version: 1, warehouse_id: 'wh2', page: built.page.id, published_at: '2026-10-31T05:00:00Z' };
  const before = { ...record, id: 'n01-u05-old', source: OLD_ROOT };
  const viewer = { 'x-forwarded-access-token': 'fake-user-token', 'x-forwarded-email': OWNER, 'content-type': 'application/json' };
  const act = (id) => post(base, `/run/${id}/api/records/act`, viewer,
    { page: built.page.id, record_keys: ['k1'], values: { action_status: 'Done' }, seen: { k1: '101' } });
  try {
    hosted.setListed([{ kind: 'inspire', id: record.id, hosted: record, owners: [OWNER] }, { kind: 'inspire', id: before.id, hosted: before, owners: [OWNER] }],
      { key: 'db' });
    const elsewhere = await act(record.id);
    assert.equal(elsewhere.status, 409, elsewhere.text);
    assert.match(JSON.parse(elsewhere.text).error, /^this page names a result table go\/inspire did not build for it, so go\/inspire records no decision on it/);
    assert.deepEqual(warehouse.calls, [], 'a page whose table go/inspire did not build runs no SQL at all');
    named = table;
    const unread = await act(record.id);
    assert.equal(unread.status, 403, unread.text);
    assert.match(JSON.parse(unread.text).error, /^Nothing was saved: you cannot read this record in Unity Catalog/);
    // SEC-02 (7800bf1a6): the viewer gate runs inside Inspire too, so the viewer's own token makes one LIMIT 0 probe per source table; every other read is the App's.
    const probes = warehouse.calls.filter((c) => c.url === '/api/2.0/sql/statements' && /^SELECT 1 FROM .* LIMIT 0$/.test(JSON.parse(c.body).statement));
    assert.ok(probes.length > 0 && probes.every((c) => c.authorization === 'Bearer fake-user-token'), 'the viewer gate probes the source tables with the viewer\'s own token');
    const sql = warehouse.calls.filter((c) => c.url === '/api/2.0/sql/statements' && !probes.includes(c));
    assert.ok(sql.length > 0, 'the shell read the record before writing');
    assert.deepEqual([...new Set(sql.map((c) => c.authorization))], ['Bearer inspire-own-token'], 'only the App\'s token reads, never the viewer\'s');
    assert.deepEqual([...new Set(sql.map((c) => JSON.parse(c.body).warehouse_id))], ['wh2']);
    assert.ok(!sql.some((c) => /MERGE INTO/.test(JSON.parse(c.body).statement)), 'nothing is written for a record the viewer cannot read');
    const stale = await act(before.id);
    // SEC-01: an older shell is no longer the bundled one, so Inspire refuses the folder (409) before it can ask the shell anything.
    assert.equal(stale.status, 409, stale.text);
    assert.match(JSON.parse(stale.text).error, /^go\/inspire will not run the page folder .*shell_core\.py is not the App shell file go\/inspire wrote\. Build the page again/);
    assert.equal(hosted.runs.size, 0, 'no page process started to record a decision');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await warehouse.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
