// d02_12 (C36-W7-02, C36-W7-03, C36-W7-04): the demo note is a corner toast, demo documents are real files, recordings carry the app version.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import JSZip from 'jszip';
import params from '../../backend/lib/inspireJobParams.js';

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
const SHOWCASES = ['kinds-retail', 'nyctaxi', 'tpcds-retail'];
const bundle = (id) => JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(new URL(`../../backend/showcase/${id}.json.br`, import.meta.url))));
const MAIN = { xlsx: 'xl/workbook.xml', pptx: 'ppt/presentation.xml', docx: 'word/document.xml' };

test('C36-W7-04: the demo note renders in the toast stack, not inside the results list', () => {
  const note = read('../src/components/DemoNote.jsx');
  assert.match(note, /fixed[^'`]*\bbottom-\d+[^'`]*\bend-\d+[^'`]*z-toast|fixed[^'`]*\bend-\d+[^'`]*\bbottom-\d+[^'`]*z-toast/, 'DemoNote sits in the bottom corner above content');
  for (const file of ['../src/components/UseCaseStrategyDetail.jsx', '../src/components/UseCaseAlerts.jsx', '../src/components/UseCaseTables.jsx', '../src/pages/ResultsPage.jsx']) {
    for (const line of read(file).split('\n').filter((l) => /<DemoNote/.test(l))) assert.doesNotMatch(line, /className=/, `${file} places the note itself: ${line.trim()}`);
  }
});

test('C36-W7-02: every showcase document asset is a readable file of its type', async () => {
  const problems = [];
  for (const id of SHOWCASES) {
    for (const [key, ex] of Object.entries(bundle(id).inspire)) {
      const ext = (decodeURIComponent(key).match(/\.(xlsx|pptx|docx)$/) || [])[1];
      if (!ext || !key.includes('/api/workspace/export')) continue;
      const bytes = Buffer.from(ex.body, 'base64');
      const zip = await JSZip.loadAsync(bytes).catch(() => null);
      const types = zip && (await zip.file('[Content_Types].xml')?.async('string'));
      if (!zip || !zip.file(MAIN[ext]) || !types || !types.includes(`/${MAIN[ext]}`)) problems.push(`${id} ${key.split('%2F').pop()}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('C36-W7-03: every showcase recording carries an rc version stamp equal to the app version', () => {
  for (const id of SHOWCASES) assert.equal(bundle(id).build, params.INSPIRE_AGENT_VERSION, `${id} was recorded on ${bundle(id).build}`);
});
