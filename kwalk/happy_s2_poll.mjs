// Step 2 poller: one browser process, polls the Discover run every 60 s until result_state is set or 120 min pass.
import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const RUN = Number(process.env.RUN_ID || 120868813221014);
const BIZ = process.env.BIZ || 'Happy path bakehouse';
const LOGF = process.env.LOGF || 's2_poll.txt';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: out });
const t0 = Date.now();
let sessionId = null;
while (Date.now() - t0 < 120 * 60 * 1000) {
  const ts = new Date().toISOString();
  try {
    const r = await s.page.request.get(`${APP}/api/run/${RUN}`);
    const j = await r.json();
    if (!sessionId) {
      const ss = await (await s.page.request.get(`${APP}/api/inspire/sessions?inspire_database=inspire_kinds_rc7._inspire&warehouse_id=0ece1cdc84e98661`)).json();
      const rows = Array.isArray(ss) ? ss : (ss.sessions || ss.items || []);
      const hit = rows.find((x) => String(x.business_name || '') === BIZ);
      if (hit) sessionId = hit.session_id;
    }
    appendFileSync(`${out}/${LOGF}`, `${ts} run=${j.life_cycle_state}/${j.result_state} dur=${j.run_duration} task=${(j.tasks||[]).map(t=>t.life_cycle_state+'/'+t.result_state).join(',')} session=${sessionId}\n`);
    if (j.result_state) { appendFileSync(`${out}/${LOGF}`, `${ts} TERMINAL ${j.result_state} ${j.state_message}\n`); break; }
  } catch (e) {
    appendFileSync(`${out}/${LOGF}`, `${ts} poll error ${String(e.message).split('\n')[0]}\n`);
  }
  await new Promise((r) => setTimeout(r, 60000));
}
await s.close();
console.log('poller done');
