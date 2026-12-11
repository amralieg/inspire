// Fake page: 5 listed runs, none is the fixture session (recorded p3 c12 cell: "(5 buttons)"). Exits 1 on failure.
import { openRunOfSession } from './openrun.mjs';
const S = '1796864061800335154', APP = 'https://app.example';
let url = APP + '/#/start'; const hist = [];
const page = {
  getByRole: () => ({ count: async () => 5, nth: (i) => ({ click: async () => { hist.push(url); url = `${APP}/#/build/17969388633082${i}`; } }) }),
  goBack: async () => { url = hist.pop(); },
  goto: async (u) => { url = u; },
  url: () => url,
};
const r = await openRunOfSession(page, S, APP, async () => {});
if (!url.includes(S)) { console.log('FAIL url', url); process.exit(1); }
console.log('PASS', r.detail);
