// REQ-631 (Amr "Red (value), Green (Discovery cost), Blue (score), and follow this all along"): value red, discovery cost saved green, score blue
// in the App (req631SavedGreenBox) and in every export. This file covers the green discovery cost in the PDF and the deck; red and blue are in cujb_exportColors / cujb_xlsxColors.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const VALUES = Object.fromEntries(ROWS.slice(0, 4).map((r, i) => [r.No, { amount: 103200 * (i + 1), currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const IN = { ...ARGS, values: VALUES };

test('REQ-631: the three metric colours are red value, green discovery cost, blue score', () => {
  assert.deepEqual([METRIC_HEX.value, METRIC_HEX.saved, METRIC_HEX.score].map((c) => c.toLowerCase()), ['#c62a14', '#22c55e', '#1d4ed8']);
});

test('REQ-631: the PDF discovery cost card wears the saved green', () => {
  const html = agentPdfPages(IN).map((p) => p.svg).join('\n');
  assert.ok(new RegExp(`border-left:4px solid ${METRIC_HEX.saved}`, 'i').test(html), 'the discovery cost card has the green rule');
});

test('REQ-631: the deck discovery cost line is drawn in the saved green', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(IN));
  const xml = (await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')))).join('\n');
  assert.ok(new RegExp(`srgbClr val="${METRIC_HEX.saved.slice(1)}"`, 'i').test(xml), 'a run in the saved green');
});
