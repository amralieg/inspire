// RC7W-W1b-04 / RC7W-W8-04: the App sits behind a proxy that reuses connections for longer than Node's 5 s default keep-alive; an idle
// socket Node closed first turns the next polled call (labels/progress, app-reads) into a 502/504. The server keeps sockets longer.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

test('the listening server keeps idle connections open past a proxy idle timeout', async () => {
  const child = spawn(process.execPath, ['-r', path.join(__dirname, 'c33KeepAliveProbe.js'), path.join(__dirname, '..', 'server.js')],
    { env: { ...process.env, PORT: '0', DATABRICKS_HOST: '' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  await new Promise((r) => { child.on('exit', r); setTimeout(() => { child.kill(); r(); }, 20000); });
  const m = out.match(/KA (\d+) (\d+)/);
  assert.ok(m, `server did not start: ${out.slice(0, 200)}`);
  assert.ok(Number(m[1]) >= 65000, `keepAliveTimeout ${m[1]}`);
  assert.ok(Number(m[2]) > Number(m[1]), `headersTimeout ${m[2]} must exceed keepAliveTimeout`);
});
