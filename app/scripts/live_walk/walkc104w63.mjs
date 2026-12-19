// c104w63 live walk of REQ-663..667 (Generate docs wizard) on an installed build, demo run (no Discover needed).
// One flow per viewport, one result row and one screenshot per REQ: <REQ>_<viewport>.png. Downloaded files land in <out>/files for the offline PDF checks (666, 667).
// Usage: --out <dir> [--route /#/demo/kinds-retail/review]
import { mkdirSync, readFileSync } from 'node:fs';
import { SCREENS, checks } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';

const MAGIC = { pdf: [0x25, 0x50, 0x44, 0x46], pptx: [0x50, 0x4b], xlsx: [0x50, 0x4b], docx: [0x50, 0x4b], png: [0x89, 0x50, 0x4e, 0x47] };
const currentPage = (d) => d.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
const toPage = async (d, want) => { for (let i = 0; i < 9 && (await currentPage(d)) !== want; i += 1) await d.getByRole('button', { name: /^Next/ }).click(); };

async function flow(page, a, files, rows) {
  const c = { 663: checks(), 664: checks(), 665: checks(), 666: checks(), 667: checks() };
  const saves = [];
  page.on('request', (r) => { if (r.method() === 'POST' && /\/docs\/save/.test(r.url())) { try { saves.push(JSON.parse(r.postData() || '{}')); } catch { saves.push({}); } } });
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
  const boxes = page.getByRole('checkbox', { name: UC_SELECT });
  for (let i = 0; i < 2; i += 1) await boxes.nth(i).check();
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /generate docs/i }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();

  // REQ-663: style step thumbnails are readable 4:3 crops, shown at least 96px wide.
  await toPage(dialog, 'style');
  const thumbs = dialog.locator('[data-doc-style-thumb]');
  await thumbs.first().waitFor();
  const shapes = await thumbs.evaluateAll((els) => Promise.all(els.map(async (img) => {
    await img.decode().catch(() => {});
    const r = img.getBoundingClientRect();
    return { ratio: img.naturalWidth / Math.max(1, img.naturalHeight), nw: img.naturalWidth, w: r.width };
  })));
  c[663].ok(shapes.length >= 4, `only ${shapes.length} style thumbnails`);
  shapes.forEach((t, i) => { c[663].ok(t.ratio > 1.2 && t.ratio < 1.45 && t.w >= 96 && t.nw > 0, `thumb ${i}: ratio ${t.ratio.toFixed(2)}, shown ${Math.round(t.w)}px of ${t.nw}px`); });
  console.log('ROW663', JSON.stringify(shapes.map((t) => [t.ratio.toFixed(2), Math.round(t.w), t.nw])));
  await page.screenshot({ path: `${a.out}/shots/REQ-663_${a.vpName}.png` });
  rows.push({ req: 'REQ-663', vp: a.vpName, c: c[663], note: `${shapes.length} thumbnails` });

  // Generate every planned file (all kinds on by default).
  await toPage(dialog, 'review');
  const gen = dialog.getByRole('button', { name: /Generate \d+ files?$/ });
  const label = (await gen.innerText()).trim();
  console.log('ROW665 generate button', label);
  await gen.click();
  const end = Date.now() + 240000;
  let ready = false;
  for (; Date.now() < end; await page.waitForTimeout(500)) { if (/\d+ files? ready/.test(await dialog.innerText())) { ready = true; break; } }
  const text = (await dialog.innerText()).replace(/\s+/g, ' ');
  console.log('ROW665 dialog after generate', text.slice(0, 600));
  c[665].ok(ready, `files not ready: ${text.slice(0, 300)}`);
  c[664].ok(saves.length > 0 && saves.every((s) => !/\/Users\/\//.test(String(s.folder || '')) && String(s.folder || '').split('/').filter(Boolean).length >= 3), `save folder has an empty user segment: ${saves.map((s) => s.folder).join(',')}`);
  console.log('ROW664 save folders', JSON.stringify([...new Set(saves.map((s) => s.folder))]));

  // REQ-665: every file downloads and is real (magic bytes).
  const names = await dialog.locator('[data-doc-file]').evaluateAll((els) => els.map((e) => e.getAttribute('data-doc-file')));
  console.log('ROW665 files', JSON.stringify(names));
  c[665].ok(names.length > 0, 'no file rows');
  const seen = new Set(names.map((n) => n.split('.').pop()));
  for (const n of names) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), dialog.getByRole('button', { name: `Download ${n}`, exact: true }).click().catch(() => {})]);
    if (!dl) { c[665].ok(false, `${n} did not download`); continue; }
    const path = `${a.out}/files/${a.vpName}_${dl.suggestedFilename()}`;
    await dl.saveAs(path);
    const got = readFileSync(path);
    const ext = n.split('.').pop();
    const magic = MAGIC[ext];
    c[665].ok(got.length > 200 && (!magic || magic.every((b, i) => got[i] === b)), `${n}: ${got.length} bytes, bad magic`);
    console.log('ROW665 downloaded', n, got.length);
  }
  c[665].ok(['pdf', 'pptx', 'xlsx'].every((k) => seen.has(k)), `kinds offered: ${[...seen].join(',')}`);
  await page.screenshot({ path: `${a.out}/shots/REQ-665_${a.vpName}.png` });
  rows.push({ req: 'REQ-665', vp: a.vpName, c: c[665], note: `${names.length} files downloaded: ${names.join(', ')}` });

  // REQ-664: a read problem shows inside the dialog, above it, once.
  const mockFrom = a.log.consoleErrors.length;
  await page.route('**/api/workspace/export*', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Path (x) doesn\'t exist.' }) }));
  const view = dialog.getByRole('button', { name: /^View / }).first();
  if (await view.count()) {
    await view.click();
    const alert = page.locator('[data-file-problem]');
    await alert.first().waitFor({ timeout: 10000 }).catch(() => {});
    const n = await alert.count();
    c[664].ok(n === 1, `${n} problem alerts`);
    if (n) {
      c[664].ok(await alert.first().evaluate((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && el.contains(hit)); }), 'problem is behind the dialog');
      c[664].ok(await dialog.locator('[data-file-problem]').count() === 1, 'problem not inside the dialog');
    }
  } else c[664].ok(false, 'no View button to provoke a read problem');
  await page.screenshot({ path: `${a.out}/shots/REQ-664_${a.vpName}.png` });
  rows.push({ req: 'REQ-664', vp: a.vpName, c: c[664], note: 'save folder has user segment; in-dialog problem on a 404 read' });
  await page.unroute('**/api/workspace/export*');
  // The 404 above is this walk's own mock: drop it from the bad-response log so only real failures count.
  a.log.badResponses = a.log.badResponses.filter((b) => !/\/api\/workspace\/export/.test(b));
  a.log.consoleErrors = a.log.consoleErrors.filter((m, i) => i < mockFrom || !/404|Failed to load resource/.test(String(m.text || m)));
  await page.screenshot({ path: `${a.out}/shots/REQ-666_${a.vpName}.png` });
  rows.push({ req: 'REQ-666', vp: a.vpName, c: c[666], note: 'PDF vector check is offline on files/' });
  await page.screenshot({ path: `${a.out}/shots/REQ-667_${a.vpName}.png` });
  rows.push({ req: 'REQ-667', vp: a.vpName, c: c[667], note: 'executive summary check is offline on files/' });
}

const lib = await import('./walklib.mjs');
const a = lib.args();
mkdirSync(`${a.out}/files`, { recursive: true });
const res = lib.results(a.out, { walk: 'c104w63', title: 'REQ-663..667 Generate docs' });
const browser = await lib.launch();
let red = 0;
for (const viewport of SCREENS) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const rows = [];
  const ctx = { ...a, vpName: viewport, log };
  let failure = '';
  try {
    await page.goto(lib.APP + (a.route || '/#/demo/kinds-retail/review'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 4000);
    await flow(page, ctx, [], rows);
  } catch (e) { failure = `step failed: ${String(e.message).split('\n')[0].slice(0, 300)}`; await page.screenshot({ path: `${a.out}/shots/ERR_${viewport}.png` }).catch(() => {}); }
  for (const r of rows) {
    const failures = [...r.c.failures, ...(failure && r.req === 'REQ-665' ? [failure] : [])];
    const row = { id: `${r.req}_${viewport}`, viewport, title: r.note, failures, shot: `shots/${r.req}_${viewport}.png`, ...log };
    row.rag = !failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    res.rows.push(row);
    console.log(row.rag, row.id, failures.join(' | '), `console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
  }
  if (failure) { res.rows.push({ id: `FLOW_${viewport}`, viewport, rag: 'FAIL', failures: [failure], ...log }); red++; console.log('FAIL FLOW', viewport, failure); }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
