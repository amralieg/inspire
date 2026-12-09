const { spawn } = require('node:child_process');
const { HOST } = require('./testHost'); // sync Q-C22-5
const http = require('node:http');
const path = require('node:path');
const { folderAnswer, folderModel } = require('./workspaceFolders');

const SERVER = path.join(__dirname, '..', '..', 'server.js');
const CLEARED_ENV = ['DATABRICKS_HOST', 'DATABRICKS_TOKEN', 'DATABRICKS_CLIENT_ID', 'DATABRICKS_CLIENT_SECRET', 'SP_CLIENT_ID', 'SP_CLIENT_SECRET',
  'INSPIRE_WAREHOUSE_ID', 'INSPIRE_DATABASE', 'NOTEBOOK_PATH', 'NODE_ENV'];

function readBody(req) {
  return new Promise((resolve) => {
    let text = '';
    req.on('data', (chunk) => { text += chunk; });
    req.on('end', () => resolve(text));
  });
}

const SHARED_FOLDERS = { '/Shared': { writers: '*' } };

// REQ-593a: a launch reads the scope's metadata as the person and saves it in the run folder; a workspace that does not model that reads nothing and takes the file.
function snapshotStub(call) {
  if (call.path === '/api/2.0/workspace/mkdirs' && /\.inspire_snapshots/.test(String(call.body && call.body.path))) return [200, {}];
  if (call.path === '/api/2.0/workspace/import' && /\.inspire_snapshots\//.test(String(call.body && call.body.path))) return [200, {}];
  if (/^SELECT .+ FROM `[^`]+`\.`information_schema`\.`\w+`/.test(String(call.body && call.body.statement))) {
    return [200, { statement_id: 's1', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }];
  }
  return null;
}

async function fakeWorkspace(answer, { folders = SHARED_FOLDERS, delay = null } = {}) {
  const calls = [];
  const model = folderModel({ folders });
  const writable = (parent, token) => {
    const grant = (model.folders[parent] || {}).writers;
    return grant === '*' || (Array.isArray(grant) && grant.includes(token));
  };
  const server = http.createServer(async (req, res) => {
    const text = await readBody(req);
    let body = text;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    const call = { method: req.method, path: req.url, token: String(req.headers.authorization || '').replace(/^Bearer /, ''), body, at: Date.now() };
    calls.push(call);
    if (delay) await pause(delay(call));
    const url = new URL(`http://x${req.url}`);
    const missing = url.pathname === '/api/2.0/workspace/get-status'
      ? [404, { error_code: 'RESOURCE_DOES_NOT_EXIST', message: `${url.searchParams.get('path')} does not exist` }] : null;
    const [status, data, headers] = answer(call)
      || snapshotStub(call)
      || folderAnswer(model, { method: req.method, pathname: url.pathname, searchParams: url.searchParams, body, token: call.token }, writable)
      || missing
      || [404, { error_code: 'NOT_FOUND', message: `not mocked ${req.method} ${req.url}` }];
    res.writeHead(status, { 'Content-Type': 'application/json', ...(headers || {}) });
    res.end(JSON.stringify(data));
  });
  await new Promise((resolve) => server.listen(0, HOST, resolve));
  return {
    url: `http://${HOST}:${server.address().port}`,
    calls,
    model,
    close: () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); }),
  };
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const LISTENING = /Inspire AI running on http:\/\/localhost:(\d+)/;

async function startInspire(env, { readyMs = 90000, command = [process.execPath, SERVER], cwd } = {}) {
  const childEnv = { PATH: process.env.PATH, HOME: process.env.HOME, PORT: '0', INSPIRE_VALUE_TOTALS_TTL_MS: '0', ...Object.fromEntries(CLEARED_ENV.map((k) => [k, ''])), ...env };
  const child = spawn(command[0], command.slice(1), { cwd, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  let url = '';
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      const hard = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, 10000);
      await exited;
      clearTimeout(hard);
    }
  };
  const deadline = Date.now() + readyMs;
  for (;;) {
    if (child.exitCode !== null) throw new Error(`server.js exited with ${child.exitCode}: ${output.slice(-3000)}`);
    const listening = output.match(LISTENING);
    if (listening) url = `http://${HOST}:${listening[1]}`;
    // Ready means the router answers JSON, not only that the port is open: /api/defaults is a JSON route, so an HTML answer (the SPA fallback
    // or an error page) keeps the harness waiting; a JSON 401 (SEC-14: a server with no App credential refuses it) still means the router is up instead of racing the first test request.
    const ready = url ? await Promise.all([fetch(`${url}/api/health`, { signal: AbortSignal.timeout(5000) }).then((resp) => resp.ok, () => false),
      fetch(`${url}/api/defaults`, { signal: AbortSignal.timeout(5000) }).then(async (resp) => /json/.test(resp.headers.get('content-type') || ''), () => false)])
      .then((checks) => checks.every(Boolean)) : false;
    if (ready) break;
    if (Date.now() > deadline) {
      await stop();
      throw new Error(`server.js did not answer /api/health within ${readyMs} ms: ${output.slice(-3000)}`);
    }
    await pause(200);
  }
  return { url, pid: child.pid, output: () => output, stop };
}

module.exports = { fakeWorkspace, startInspire };
