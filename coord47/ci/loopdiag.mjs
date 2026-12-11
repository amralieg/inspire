import http from 'node:http';
import { chromium } from 'playwright';
const log = (...a) => console.log('[loopdiag]', ...a);
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT ' + what)), ms))]);
const srv = http.createServer((q, r) => { r.end('<h1>ok</h1>'); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
log('node listen', port);
log('node fetch', await withTimeout(fetch(`http://127.0.0.1:${port}/`).then(r => r.text()), 10000, 'fetch').catch(e => 'ERR ' + e.message));
for (const args of [[], ['--no-proxy-server'], ['--proxy-bypass-list=<-loopback>'], ['--host-resolver-rules=MAP localhost 127.0.0.1']]) {
  for (const host of ['127.0.0.1', 'localhost', '[::1]']) {
    let b, out;
    try {
      b = await withTimeout(chromium.launch({ args, timeout: 30000 }), 40000, 'launch');
      const p = await b.newPage();
      await p.goto(`http://${host}:${port}/`, { timeout: 10000 });
      out = await p.textContent('h1');
    } catch (e) { out = 'ERR ' + e.message.split('\n')[0]; }
    try { await withTimeout(b?.close() ?? Promise.resolve(), 10000, 'close'); } catch {}
    log('chromium', JSON.stringify(args), host, out);
  }
}
srv.close(); process.exit(0);
