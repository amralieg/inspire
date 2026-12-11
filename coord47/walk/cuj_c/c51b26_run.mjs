// c51 b26 driver: runs several walk scripts one after another inside ONE serverless job (submit budget).
// Args: --steps <base64 json [[script, [args..]], ..]> ; {UC} / {APP} / {HOST} in args are replaced by the use case title the first step auto-picked and the generated App it built
// (read from the Apps API with the walk token: the App that did not exist before step 1). {SLEEP:n} as script = pause n seconds. Each step gets --out <out>/<NN>_<script>.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { args } from './walklib.mjs';
const a = args();
const steps = JSON.parse(Buffer.from(a.steps, 'base64').toString());
const host = process.env.WALK_HOST, tok = process.env.WALK_TOKEN;
const apps = async () => { const o = []; let pt = ''; for (let i = 0; i < 20; i++) { const r = await fetch(`${host}/api/2.0/apps?page_size=100${pt ? `&page_token=${pt}` : ''}`, { headers: { Authorization: `Bearer ${tok}` } }); const j = await r.json(); o.push(...(j.apps || [])); pt = j.next_page_token; if (!pt) break; } return o; };
const before = new Set((await apps().catch(() => [])).map((x) => x.name));
const ctx = { UC: '', APP: '', HOST: '' };
const summary = [];
for (const [i, [script, argv0]] of steps.entries()) {
  if (script.startsWith('SLEEP')) { await new Promise((r) => setTimeout(r, Number(argv0[0]) * 1000)); continue; }
  if (i === 1 || (!ctx.APP && i > 0)) { // after the build step: find the new App and the title
    const t = `${a.out}/01_cujc_setup31/auto_title.txt`; if (existsSync(t)) ctx.UC = readFileSync(t, 'utf8').trim();
    for (let k = 0; k < 40 && !ctx.APP; k++) {
      const now = await apps().catch(() => []); const nw = now.filter((x) => !before.has(x.name));
      if (nw.length) { ctx.APP = nw[0].url; ctx.HOST = nw[0].name; console.log(`::driver new App ${nw[0].name} ${nw[0].url} ${nw[0].compute_status?.state}`); }
      else if (k === 0) console.log('::driver no new App after the build step (use case joined an existing App?)');
      if (!ctx.APP) await new Promise((r) => setTimeout(r, 30000));
      if (!nw.length && k >= 2) break;
    }
  }
  const argv = argv0.map((x) => x.replace('{UC}', ctx.UC).replace('{APP}', ctx.APP).replace('{HOST}', ctx.HOST));
  const out = `${a.out}/${String(i + 1).padStart(2, '0')}_${script.replace('.mjs', '')}`;
  mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  console.log(`::driver step ${i + 1} ${script} ${argv.join(' ')}`);
  const r = spawnSync('node', [`${process.cwd()}/${script}`, '--out', out, ...argv], { stdio: 'inherit', env: process.env });
  summary.push({ step: i + 1, script, argv, out, rc: r.status, seconds: Math.round((Date.now() - t0) / 1000), ctx: { ...ctx } });
  writeFileSync(`${a.out}/driver.json`, JSON.stringify(summary, null, 1));
}
