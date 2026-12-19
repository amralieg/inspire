// wb21r9 (REQ-357, REQ-374 App naming): open the delivered MVP App (WALK_APP = the MVP App) and record the trust message it shows. 
// Usage: --vp desktop|laptop [--driver unitPrice]. The row text is kept in meta so the reviewer reads the exact words.
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args();
const vp = a.vp || 'desktop';
const res = results(a.out, { walk: 'walk357' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
const m = mark(log);
await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(async () => { await page.goto(`${process.env.WALK_APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); });
await settle(page, 8000);
const text = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
await page.screenshot({ path: `${a.out}/shots/REQ-357_${vp}.png` }).catch(() => {});
const driver = String(a.driver || 'unitPrice');
const names = new RegExp(`${driver}|price`, 'i').test(text) && /(never|does not|doesn't|same|one value|no variation|vary|varies)/i.test(text);
const scope = /(left out|first run|all records|whole data|all rows)/i.test(text);
const l = since(log, m);
const clean = !l.consoleErrors.length && !l.pageErrors.length && !l.badResponses.length;
res.rows.push({ id: 'REQ-357_trust_message', viewport: vp, rag: clean && /not trusted|trust/i.test(text) ? 'PASS' : 'FAIL', namesDataFact: names, namesScope: scope, ...l });
res.meta = { text: text.slice(0, 4000) };
res.save();
console.log(JSON.stringify(res.rows), text.slice(0, 1500));
await browser.close();
