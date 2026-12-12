// The walk bearer token lives 1 h; a seed walk runs longer. walk_job.py re-mints it into WALK_TOKEN_FILE and every open context must pick it up. Exits 1 on failure.
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const f = `${mkdtempSync(`${tmpdir()}/wt-`)}/tok`;
writeFileSync(f, 'old-token');
Object.assign(process.env, { WALK_APP: 'https://app.example', WALK_TOKEN: 'old-token', WALK_TOKEN_FILE: f, WALK_TOKEN_POLL_MS: '30' });
const { openContext } = await import('./walklib.mjs');
const sent = [];
const ctx = { addInitScript: async () => {}, setExtraHTTPHeaders: async (h) => { sent.push(h.Authorization); },
  newPage: async () => ({ setDefaultTimeout() {}, on() {} }) };
let first;
await openContext({ newContext: async (o) => { first = o.extraHTTPHeaders.Authorization; return ctx; } });
writeFileSync(f, 'new-token');
await new Promise((r) => setTimeout(r, 200));
if (first !== 'Bearer old-token' || !sent.includes('Bearer new-token')) { console.log('FAIL first=', first, 'refreshed=', sent); process.exit(1); }
console.log('PASS open context re-reads the refreshed token');
process.exit(0);
