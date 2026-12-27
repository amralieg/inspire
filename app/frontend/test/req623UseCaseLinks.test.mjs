// REQ-623 (Amr "each ID must link to the Inspire use case run ... open the page with the side panel for that use case; all PDF, PPTX, Excel, infographic must contain the link"):
// every use-case ID in the Excel, PDF, PPTX and infographic is a hyperlink to <App>/#/review/<session>/<id>. Without an App address there is no broken link.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';
import { useCaseUrl } from '../src/lib/brand.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const APP = 'https://x.app'; const SID = '42';
const linksIn = (s) => [...String(s).matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));

test('REQ-623: Excel IDs are HYPERLINK formulas to the use case page; no App address, no link', async () => {
  const sheets = async (extra) => {
    const zip = await JSZip.loadAsync(Buffer.from(await (await buildUseCasesXlsx([{ id: 'AI1-U1', name: 'Price check', score: 7 }], {}, 'Acme', null, 'xlsx', ...extra)).arrayBuffer()));
    const names = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f));
    return (await Promise.all(names.map((f) => zip.file(f).async('string')))).join('\n');
  };
  assert.match(await sheets([{ appUrl: APP, sessionId: SID }]), /HYPERLINK\("https:\/\/x\.app\/#\/review\/42\/AI1-U1"/);
  assert.doesNotMatch(await sheets([]), /HYPERLINK\([^)]*\/#\/review\//);
});

test('REQ-623: the PDF links the run and every use case it prints', () => {
  const uc = ROWS.slice(0, 3);
  const pages = agentPdfPages({ ...ARGS, useCases: uc, appUrl: APP, sessionId: SID });
  const all = pages.flatMap((p) => linksIn(p.svg));
  assert.ok(all.includes(`${APP}/#/review/${SID}`), 'the run link');
  for (const r of uc) assert.ok(all.some((u) => u.startsWith(`${APP}/#/review/${SID}/`) && u.includes(encodeURIComponent(String(r.No).replace(/^[A-Z]\d+-/, ''))) || u === useCaseUrl(APP, SID, r.No)), `${r.No} has its link`);
  assert.ok(!agentPdfPages({ ...ARGS, useCases: uc }).flatMap((p) => linksIn(p.svg)).some((u) => /#\/review\//.test(u)), 'no App address, no link');
});

test('REQ-623: every use case slide of the deck links to its use case', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...ARGS, appUrl: APP, sessionId: SID }));
  const rels = (await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/_rels\/.+\.rels$/.test(f)).map((f) => zip.file(f).async('string')))).join('\n');
  const n = (rels.match(new RegExp(`Target="${APP.replace(/[.]/g, '\\.')}/#/review/${SID}/`, 'g')) || []).length;
  assert.ok(n >= 3, `>= 3 use case links in the deck, got ${n}`);
});

test('REQ-623: the use case infographic carries the link to its use case', () => {
  const svg = infographicFor(ROWS[0], { orientation: 'landscape', scenario: 'journey', appUrl: APP, sessionId: SID });
  assert.ok(linksIn(svg).some((u) => u.startsWith(`${APP}/#/review/${SID}/`)), 'an anchor to the use case page');
});

test('REQ-623: the Data used sheet links its use case IDs to the run page when the App address is known', async () => {
  const data = async (extra) => {
    const zip = await JSZip.loadAsync(Buffer.from(await (await buildUseCasesXlsx([{ id: 'AI1-U1', name: 'Price check', score: 7, 'Tables Involved': 'c.s.t' }], {}, 'Acme', null, 'xlsx', ...extra)).arrayBuffer()));
    return zip.file('xl/worksheets/sheet4.xml').async('string');
  };
  assert.match(await data([{ appUrl: APP, sessionId: SID }]), /HYPERLINK\("https:\/\/x\.app\/#\/review\/42","AI1-U1"/);
  assert.doesNotMatch(await data([]), /HYPERLINK/);
});
