// Fake page: 5 listed runs, none is the fixture session (recorded p3 c12 cell: "(5 buttons)"). Exits 1 on failure.
import { openRunOfSession } from './openrun.mjs';
const S = '1796864061800335154', APP = 'https://app.example';
let url = APP + '/#/start'; const hist = [];
const page = {
  locator: () => ({ waitFor: async () => {} }),
  getByRole: () => ({ count: async () => 5, nth: (i) => ({ click: async () => { hist.push(url); url = `${APP}/#/build/17969388633082${i}`; } }) }),
  goBack: async () => { url = hist.pop(); },
  goto: async (u) => { url = u; },
  url: () => url,
};
const r = await openRunOfSession(page, S, APP, async () => {});
if (!url.includes(S)) { console.log('FAIL url', url); process.exit(1); }
console.log('PASS', r.detail);
// gateopus (REQ-668): the list is still loading (0 buttons) on first paint; the session is listed 3rd once it has loaded.
{
  let loading = true, u2 = APP + '/#/start'; const h2 = [];
  const p2 = {
    locator: (sel) => ({ waitFor: async (o) => { if (sel === '[data-runs-loading]' && o.state === 'detached') loading = false; } }),
    getByRole: () => ({ count: async () => (loading ? 0 : 5), nth: (i) => ({ click: async () => { h2.push(u2); u2 = `${APP}/#/build/${i === 2 ? S : '17969388633082' + i}`; } }) }),
    goBack: async () => { u2 = h2.pop(); }, goto: async (x) => { u2 = x; }, url: () => u2,
  };
  const r2 = await openRunOfSession(p2, S, APP, async () => {});
  if (r2.detail !== 'opened #2 of 5') { console.log('FAIL counted the runs before the list loaded:', r2.detail); process.exit(1); }
  console.log('PASS', r2.detail);
}
