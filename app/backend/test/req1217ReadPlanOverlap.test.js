// REQ-1217 (run/check over the 3000 ms bar) and REQ-1260 (cold preflight): the read plan asks tables, schemas, catalogs and files together,
// so a cold check waits for the slowest kind of read, not the sum. The answer itself (what is unreadable, what is unchecked) does not change.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');

const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body), json: async () => body });
const REQ = () => ({ dbHost: 'https://ws.example', dbToken: 'app-token', dbTokenKind: 'app', headers: {} });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A workspace that answers each call after a delay and counts how many are in flight at once, by kind of read.
function workspace({ unreadableTable = '', unreadableFile = '' } = {}) {
  const live = { now: new Set(), together: 0 };
  const dbFetch = async (host, token, path) => {
    const kind = path.includes('/unity-catalog/tables/') ? 'table' : path.includes('get-status') ? 'file' : 'other';
    live.now.add(kind);
    live.together = Math.max(live.together, live.now.size);
    await sleep(60);
    live.now.delete(kind);
    if (kind === 'table') return decodeURIComponent(path).includes(unreadableTable) && unreadableTable ? reply(403, { error_code: 'PERMISSION_DENIED', message: 'no' }) : reply(200, {});
    if (kind === 'file') return decodeURIComponent(path).includes(unreadableFile) && unreadableFile ? reply(404, { message: 'not found' }) : reply(200, {});
    return reply(404, {});
  };
  return { dbFetch, live };
}

test('REQ-1217: a table read and a file read of one check are in flight together (fail before: files waited for every table)', async () => {
  const { dbFetch, live } = workspace();
  const reads = await U.runReadPlan(dbFetch, REQ(), { tables: ['main.s.a', 'main.s.b'], files: ['/Workspace/Shared/notes'] });
  assert.equal(reads.refusal, null, JSON.stringify(reads.refusal));
  assert.ok(live.together >= 2, `at most ${live.together} kind of read in flight at once`);
});

test('REQ-1217: overlapping the reads keeps the verdicts: an unreadable table is skipped, an unreadable file refuses the run', async () => {
  const tableOnly = workspace({ unreadableTable: 'main.s.b' });
  const skipped = await U.runReadPlan(tableOnly.dbFetch, REQ(), { tables: ['main.s.a', 'main.s.b'], files: ['/Workspace/Shared/notes'] });
  assert.equal(skipped.refusal, null);
  assert.deepEqual(skipped.skipped, ['main.s.b']);
  assert.equal(skipped.scope, 'main.s.a');
  const fileGone = workspace({ unreadableFile: 'notes' });
  const refused = await U.runReadPlan(fileGone.dbFetch, REQ(), { tables: ['main.s.a'], files: ['/Workspace/Shared/notes'] });
  assert.ok(refused.refusal, 'a file the App cannot read refuses the run');
});
