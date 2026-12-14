import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP } from './walklib.mjs';
const a = args(); const browser = await launch(); const { context } = await openContext(browser, {});
const o = [];
for (const p of ['/', '/api/health', '/api/home', '/api/defaults', '/api/me', '/api/records', '/api/config']) {
  const r = await context.request.get(APP + p).catch((e) => ({ status: () => 'ERR', text: async () => String(e) }));
  o.push(`${p} ${r.status()} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 500)}`);
}
writeFileSync(`${a.out}/probe.txt`, o.join('\n')); console.log(o.join('\n')); await browser.close();
