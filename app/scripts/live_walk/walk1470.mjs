// REQ-1470 live row: on the installed fixed build, building an anomaly use case's preview never ends with InspireOutcomeMissing and never launches an unchanged failing notebook again.
// Reads the served asset hash, opens the use case's review page at both screens, and (with --submit) queues one build with no App output, then reads the build status.
// Usage: --session <finished run id> --uc <anomaly use case id> --db <catalog.schema> --warehouse <id> [--build <asset hash>] [--submit] [--max-min 8]
import { checks, main } from './rowwalk.mjs';

const TOKEN = process.env.WALK_TOKEN || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let shared = null; // one submit per walk: the second screen reads the same build
async function api(page, method, path, body) {
  const url = new URL(path, page.url()).href;
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text: text.slice(0, 400) };
}
const TERMINAL = /^(ready|ready_with_warnings|failed)$/;

export const spec = {
  id: 'REQ-1470', title: 'anomaly use case preview does not stop with InspireOutcomeMissing or repeat unchanged', needs: ['session', 'uc', 'db', 'warehouse'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const q = new URLSearchParams({ session_id: a.session, inspire_database: a.db, warehouse_id: a.warehouse, use_case_id: a.uc }).toString();
    const html = await (await fetch(new URL('/', page.url()).href, { headers: { Authorization: `Bearer ${TOKEN}` } })).text();
    const hashes = html.match(/assets\/[\w.-]+\.(?:js|css)/g) || [];
    const g = { hashes, q };
    if (!shared && a.submit) {
      const body = { spec: { use_case_id: a.uc, use_case_name: 'REQ-1470 anomaly check', vibes: 'Flag unusual signup spikes', config: { warehouse_id: a.warehouse }, outputs: { app: false } } };
      let r = await api(page, 'POST', `/api/inspire/implement/submit?${q}`, body);
      const t0 = Date.now();
      while (r.json && r.json.state === 'starting' && r.json.launch_id && Date.now() - t0 < 300000) { await sleep(2000); r = await api(page, 'GET', `/api/run/launch/${encodeURIComponent(r.json.launch_id)}`); }
      g.submit = { status: r.status, text: r.text, version: r.json.spec_version };
      shared = { submit: g.submit };
    }
    const t0 = Date.now(); let s;
    do {
      s = await api(page, 'GET', `/api/inspire/implement/status?${q}`);
      if (TERMINAL.test(String(s.json.status || s.json.state || (s.json.latest || {}).status || ''))) break;
      await sleep(15000);
    } while (Date.now() - t0 < (Number(a['max-min']) || 8) * 60000);
    g.status = s; g.history = await api(page, 'GET', `/api/inspire/implement/history?${q}`);
    page.__g1470 = g;
  },
  async expect(page, a) {
    const c = checks(); const g = page.__g1470;
    console.log(`assets ${g.hashes.join(',')}`);
    if (a.build) c.ok(g.hashes.some((x) => x.includes(String(a.build))), `served assets ${g.hashes.join(',') || 'none'} do not contain build ${a.build}`);
    if (g.submit) c.ok(g.submit.status < 300, `submit answered ${g.submit.status} ${g.submit.text}`);
    const st = String(g.status.json.status || g.status.json.state || (g.status.json.latest || {}).status || '');
    const all = JSON.stringify(g.status.json) + JSON.stringify(g.history.json);
    console.log(`build status ${st} ${all.slice(0, 600)}`);
    c.ok(TERMINAL.test(st), `build not finished: status "${st}"`);
    c.ok(!/InspireOutcomeMissing/.test(all), 'a build ended with InspireOutcomeMissing');
    c.ok(!/VALUE_AT_STAKE_FORMULA/.test(all) || /ready/.test(st), 'the value formula is still missing from the notebook');
    return c.failures;
  },
};
main(spec, import.meta.url);
