import http from 'node:http';
import { chromium } from 'playwright';
const srv = http.createServer((q, r) => { r.end('<h1>ok</h1>'); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
console.log('node listen', port);
const t = await fetch(`http://127.0.0.1:${port}/`).then(r => r.text()).catch(e => 'ERR ' + e.message);
console.log('node fetch', t);
for (const args of [[], ['--no-sandbox'], ['--no-proxy-server'], ['--no-sandbox','--no-zygote','--single-process']]) {
  for (const host of ['127.0.0.1', 'localhost']) {
    let out;
    try { const b = await chromium.launch({ args }); const p = await b.newPage();
      await p.goto(`http://${host}:${port}/`, { timeout: 15000 }); out = await p.textContent('h1'); await b.close(); }
    catch (e) { out = 'ERR ' + e.message.split('\n')[0]; }
    console.log('chromium', JSON.stringify(args), host, out);
  }
}
console.log('proxy env', Object.keys(process.env).filter(k => /proxy/i.test(k)));
srv.close();
