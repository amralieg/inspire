// c51 batch: run several walk steps in one serverless job. Usage: --plan '<json [{script,args:[..],id}]>' --out OUT
// Args may contain {session}/{run} = values from the previous step's results.json. A crashed step is red (rc!=0 recorded).
import { spawnSync } from 'node:child_process'; import { readFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
const argv = process.argv.slice(2); const get = (k) => argv[argv.indexOf(k) + 1];
const plan = JSON.parse(get('--plan')); const out = get('--out'); const sum = [];
let prev = {}; let jsBundle = null;
try { const r = await fetch(`${process.env.WALK_APP}/api/defaults`, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } }); jsBundle = (await r.json()).jsBundle || null; } catch (e) { jsBundle = 'err ' + e.message; }
console.log(`::jsBundle ${jsBundle}`);
for (const s of plan) {
  const o = `${out}/${s.id}`; mkdirSync(o, { recursive: true });
  const args = s.args.map((x) => x.replace('{session}', prev.session || '').replace('{run}', prev.run || ''));
  console.log(`::batch ${s.id} ${s.script} ${args.join(' ')}`);
  const t0 = Date.now();
  const r = spawnSync('node', [`${process.cwd()}/${s.script}`, '--out', o, ...args], { stdio: 'inherit', env: process.env });
  let res = null; try { res = JSON.parse(readFileSync(`${o}/results.json`, 'utf8')); } catch {}
  if (res && (res.session || res.meta?.session)) prev = { session: res.session || res.meta?.session, run: res.run || res.meta?.run };
  sum.push({ id: s.id, rc: r.status, secs: Math.round((Date.now() - t0) / 1000), rows: res ? res.rows.length : null, session: res?.session, run: res?.run });
  console.log(`::batch-done ${s.id} rc=${r.status} results=${!!res}`);
}
writeFileSync(`${out}/batch.json`, JSON.stringify({ jsBundle, steps: sum }, null, 1));
process.exit(sum.some((x) => x.rc !== 0 || x.rows === null) ? 1 : 0);
