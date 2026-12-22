// REQ-135: every finished run gets the use case Excel by default, with the strategy PDF. Real useCaseWorkbookNeeded() and saveUseCaseWorkbook().
import test from 'node:test';
import assert from 'node:assert/strict';
import { useCaseWorkbookNeeded, saveUseCaseWorkbook } from '../../src/lib/strategyDoc.js';

const session = { session_id: 7, completed_on: '2026-12-01T10:00:00Z', processing_status: 'completed' };
const UC = [{ id: 1, name: 'Churn' }];
const pdf = { name: 'Acme_strategy.pdf', path: '/r/Acme_strategy.pdf', is_directory: false };
const xlsx = { name: 'Acme_use_cases.xlsx', path: '/r/Acme_use_cases.xlsx', is_directory: false };

test('REQ-135: a finished run with no workbook listed needs one', () => {
  assert.equal(useCaseWorkbookNeeded({ session, useCases: UC, rootFiles: [pdf], tree: {} }), true);
});

test('REQ-135: must-keep, a listed workbook, no use cases, an unread listing or a failed run builds nothing', () => {
  assert.equal(useCaseWorkbookNeeded({ session, useCases: UC, rootFiles: [pdf, xlsx], tree: {} }), false);
  assert.equal(useCaseWorkbookNeeded({ session, useCases: [], rootFiles: [pdf], tree: {} }), false);
  assert.equal(useCaseWorkbookNeeded({ session, useCases: UC, rootFiles: null, tree: {} }), false);
  assert.equal(useCaseWorkbookNeeded({ session: { ...session, processing_status: 'failed' }, useCases: UC, rootFiles: [pdf], tree: {} }), false);
});

test('REQ-135: the workbook is saved once under the run name and marks no use case documented', async () => {
  const calls = [];
  globalThis.window ??= { dispatchEvent() {}, location: { origin: 'https://app.test' } };
  globalThis.CustomEvent ??= class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
  globalThis.sessionStorage ??= { getItem: () => null, setItem() {} };
  const post = async (url, body) => { calls.push([url, body]); return { path: `${body.folder}/${body.name}` }; };
  await saveUseCaseWorkbook({ post, folder: '/r', businessName: 'Acme', useCases: UC, values: {}, summary: [], foundations: [], inspireDatabase: 'db', warehouseId: 'w', sessionId: 7,
    build: async () => new Uint8Array([80, 75]) });
  const saves = calls.filter(([url]) => url === '/api/inspire/docs/save');
  assert.equal(saves.length, 1);
  assert.match(saves[0][1].name, /^Acme_use_cases\.xlsx$/);
  assert.equal(saves[0][1].use_case_ids, undefined);
});
