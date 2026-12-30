import test from 'node:test';
import assert from 'node:assert/strict';

const useCase = (name) => ({ No: 'P01-U01', Name: name, Statement: 'Stores sell a different mix.', Domain: 'Sales', Type: 'Risk' });
const runs = { 111: { business_name: 'Cafe Sales', use_cases: [useCase('Run A case')] }, 222: { business_name: 'Demo', use_cases: [useCase('Run B case')] } };
const settings = { inspireDatabase: 'main.x', warehouseId: 'w1' };

function harness({ serverIgnoresSession }) {
  const saved = [];
  globalThis.document = { body: { appendChild() {} }, createElement: () => ({ click() { saved.push('click'); }, remove() {} }) };
  globalThis.URL.createObjectURL = () => 'blob:x';
  const apiFetch = async (url) => {
    if (!url.includes('/api/inspire/results')) return {};
    const asked = new URLSearchParams(url.split('?')[1]).get('session_id');
    const served = serverIgnoresSession ? '222' : asked;
    return { results: runs[served], session_id: served, found: true };
  };
  return { saved, apiFetch, apiPostJson: async () => ({}) };
}

test('REQ-1601: the run Download refuses an answer for another run than the one on screen, and makes no file', async () => {
  const { saved, apiFetch, apiPostJson } = harness({ serverIgnoresSession: true });
  const { runDownload } = await import('../../src/lib/docgen/runDownload.js');
  await assert.rejects(runDownload({ kind: 'xlsx', sessionId: 111, session: { session_id: 111 }, settings, apiFetch, apiPostJson }), /not the run|another run/i);
  assert.deepEqual(saved, []);
});

test('REQ-1601: the run Download makes the file from the run on screen when the answer is for that run', async () => {
  const { saved, apiFetch, apiPostJson } = harness({ serverIgnoresSession: false });
  const { runDownload } = await import('../../src/lib/docgen/runDownload.js');
  await runDownload({ kind: 'xlsx', sessionId: 111, session: { session_id: 111 }, settings, apiFetch, apiPostJson });
  assert.ok(saved.length >= 1);
});
