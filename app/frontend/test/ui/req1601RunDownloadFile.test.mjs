import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';

const useCase = (name) => ({ No: 'P01-U01', Name: name, Statement: 'Stores sell a different mix.', Domain: 'Sales', Type: 'Risk' });
const runs = { 111: { business_name: 'Cafe Sales', use_cases: [useCase('Run A case')] }, 222: { business_name: 'Demo', use_cases: [useCase('Run B case')] } };
const NEWEST = '222';

test('REQ-1601: Download for run A while run B is newer returns the file of run A', async () => {
  const blobs = [];
  globalThis.document = { body: { appendChild() {} }, createElement: () => ({ click() {}, remove() {} }) };
  globalThis.URL.createObjectURL = (b) => { blobs.push(b); return 'blob:x'; };
  const apiFetch = async (url) => {
    if (!url.includes('/api/inspire/results')) return {};
    const asked = new URLSearchParams(url.split('?')[1]).get('session_id');
    const served = runs[asked] ? asked : NEWEST;
    return { results: runs[served], session_id: served, found: true };
  };
  const { runDownload } = await import('../../src/lib/docgen/runDownload.js');
  await runDownload({ kind: 'xlsx', sessionId: 111, session: { session_id: 111 }, settings: { inspireDatabase: 'main.x', warehouseId: 'w1' }, apiFetch, apiPostJson: async () => ({}) });
  assert.equal(blobs.length, 1);
  const zip = await JSZip.loadAsync(Buffer.from(await blobs[0].arrayBuffer()));
  const text = (await Promise.all(Object.keys(zip.files).filter((f) => f.endsWith('.xml')).map((f) => zip.files[f].async('string')))).join('');
  assert.ok(text.includes('Run A case'), 'the workbook lists the use case of run A');
  assert.ok(!text.includes('Run B case'), 'the workbook has nothing of the newer run B');
});
