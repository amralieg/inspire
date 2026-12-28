import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';
import { ARGS, ROWS, IDS } from './c27x_fixture.mjs';

const APP = 'https://x.app'; const SID = '42';
const linksIn = (s) => [...String(s).matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const decoded = (u) => decodeURIComponent(u);

test('REQ-623: every use case ID in the Excel is a HYPERLINK to its own use case page', async () => {
  const rows = IDS.map((id, i) => ({ id, name: `Case ${i}`, score: i }));
  const zip = await JSZip.loadAsync(Buffer.from(await (await buildUseCasesXlsx(rows, {}, 'Acme', null, 'xlsx', { appUrl: APP, sessionId: SID })).arrayBuffer()));
  const xml = (await Promise.all(Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')))).join('\n');
  for (const id of IDS) assert.ok(xml.includes(`HYPERLINK("${APP}/#/review/${SID}/${encodeURIComponent(id)}"`), `${id} links`);
});

test('REQ-623: every use case ID the PDF prints links to its own use case page', () => {
  const links = agentPdfPages({ ...ARGS, appUrl: APP, sessionId: SID }).flatMap((p) => linksIn(p.svg)).map(decoded);
  const printed = IDS.filter((id) => agentPdfPages({ ...ARGS, appUrl: APP, sessionId: SID }).some((p) => p.svg.includes(id)));
  assert.ok(printed.length >= 3);
  for (const id of printed) assert.ok(links.includes(`${APP}/#/review/${SID}/${id}`), `${id} links`);
});

test('REQ-623: every use case ID shown in the deck is a hyperlink to its own use case page', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...ARGS, appUrl: APP, sessionId: SID }));
  const seen = new Set(); const linked = new Set();
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(f).async('string');
    const rel = (await zip.file(f.replace('slides/', 'slides/_rels/') + '.rels')?.async('string')) || '';
    const targets = {};
    for (const m of rel.matchAll(/<Relationship\b[^>]*>/g)) { const id = /Id="([^"]+)"/.exec(m[0]); const t = /Target="([^"]+)"/.exec(m[0]); if (id && t) targets[id[1]] = decoded(t[1].replace(/&amp;/g, '&')); }
    for (const run of xml.matchAll(/<a:r>(.*?)<\/a:r>/gs)) {
      const text = [...run[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((a) => a[1]).join('');
      const h = /hlinkClick[^>]*r:id="([^"]+)"/.exec(run[1]);
      for (const id of IDS) if (text.includes(id)) { seen.add(id); if (h && targets[h[1]] === `${APP}/#/review/${SID}/${id}`) linked.add(id); }
    }
  }
  assert.ok(seen.size >= 3);
  assert.deepEqual([...seen].filter((id) => !linked.has(id)), []);
});

test('REQ-623: every use case infographic links to its own use case page', () => {
  for (const scenario of ['journey', 'story']) {
    for (const r of ROWS) {
      const svg = infographicFor(r, { orientation: 'landscape', scenario, appUrl: APP, sessionId: SID });
      assert.ok(linksIn(svg).map(decoded).includes(`${APP}/#/review/${SID}/${r.No}`), `${r.No} links in the ${scenario} infographic`);
    }
  }
});
