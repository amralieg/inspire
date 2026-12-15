// Prints the first host on which headless Chromium can reach a local HTTP server (serverless sandboxes may block loopback).
import http from 'node:http';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';
const ip = (() => { try { return execSync('hostname -I').toString().trim().split(/\s+/)[0]; } catch { return ''; } })();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
for (const host of ['127.0.0.1', 'localhost', ip].filter(Boolean)) {
  const s = http.createServer((_q, r) => r.end('ok'));
  await new Promise((r) => s.listen(0, host === 'localhost' ? '127.0.0.1' : host, r));
  try { const p = await browser.newPage(); await p.goto(`http://${host}:${s.address().port}/`, { timeout: 5000 }); console.error('LOOPBACK ok', host); console.log(host); s.close(); await browser.close(); process.exit(0); }
  catch (e) { console.error('LOOPBACK fail', host, String(e.message).split('\n')[0]); }
  s.close();
}
await browser.close(); console.log('');
