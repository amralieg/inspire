// REQ-471: a metastore with hundreds of catalogs lists them ~60 per page, one page after the other. The App's grant reads must overlap that
// listing (start with each page), not wait for the last page: the Data step otherwise sat on "Loading your catalogs" for ~30 s.
const test = require('node:test');
const assert = require('node:assert/strict');
const { listCatalogs } = require('../lib/ucReads');
const { spGrantedCatalogs, readAhead } = require('../lib/spCatalogs');

const PAGES = 6;
const PER_PAGE = 50;
const TOTAL = PAGES * PER_PAGE;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function fakeUc(log) {
  return async (host, token, path) => {
    const url = new URL(path, 'https://h');
    if (url.pathname.endsWith('/catalogs')) {
      const page = Number(url.searchParams.get('page_token') || 0);
      log.push(`page ${page}`);
      await wait(20);
      const catalogs = Array.from({ length: PER_PAGE }, (_, i) => ({ name: `cat_${page * PER_PAGE + i}` }));
      return new Response(JSON.stringify({ catalogs, ...(page + 1 < PAGES ? { next_page_token: String(page + 1) } : {}) }), { status: 200 });
    }
    log.push('held');
    await wait(5);
    return new Response(JSON.stringify({ privilege_assignments: [{ privileges: [{ privilege: 'USE_CATALOG' }, { privilege: 'USE_SCHEMA' }, { privilege: 'SELECT' }] }] }), { status: 200 });
  };
}

test('grant reads start while the catalog pages are still being read, and every catalog is read once (REQ-471)', async () => {
  const log = [];
  const dbFetch = fakeUc(log);
  const ahead = readAhead(dbFetch, 'h', 'sp-token', 'sp');
  const listed = await listCatalogs(dbFetch, 'h', 'person-token', { onPage: ahead.onPage });
  assert.equal(listed.items.length, TOTAL);
  const firstHeld = log.indexOf('held');
  const lastPage = log.lastIndexOf(`page ${PAGES - 1}`);
  assert.ok(firstHeld >= 0 && firstHeld < lastPage, `a grant read started before the last page was asked for (held at ${firstHeld}, last page at ${lastPage})`);
  const granted = await spGrantedCatalogs(dbFetch, 'h', 'sp-token', 'sp', listed, 0, null, ahead);
  assert.equal(granted.names.size, TOTAL);
  assert.equal(log.filter((l) => l === 'held').length, TOTAL, 'one grant read per catalog, none repeated');
  assert.equal(granted.names.get('cat_7').inspireReadable, true);
});

test('without read-ahead the grant reads wait for the whole listing (the shape the fix removes)', async () => {
  const log = [];
  const dbFetch = fakeUc(log);
  const listed = await listCatalogs(dbFetch, 'h', 'person-token');
  assert.equal(log.includes('held'), false);
  const granted = await spGrantedCatalogs(dbFetch, 'h', 'sp-token', 'sp', listed);
  assert.equal(granted.names.size, TOTAL);
});

// REQ-471: Unity Catalog answers about 25 permission reads a second, so 324 catalogs cannot all be read in a few seconds. The read ends at `until`;
// the catalogs read by then keep their state, the others are listed without a verdict (a cut listing proves nothing about them).
test('grant reads end at the deadline: read catalogs keep their state, the rest are unknown and the answer is cut (REQ-471)', async () => {
  const log = [];
  const slow = fakeUc(log);
  const dbFetch = async (host, token, path) => {
    if (!new URL(path, 'https://h').pathname.endsWith('/catalogs')) await wait(40); // each read takes 40 ms; 16 in flight
    return slow(host, token, path);
  };
  const ahead = readAhead(dbFetch, 'h', 'sp-token', 'sp');
  const listed = await listCatalogs(dbFetch, 'h', 'person-token', { onPage: ahead.onPage });
  const started = Date.now();
  const granted = await spGrantedCatalogs(dbFetch, 'h', 'sp-token', 'sp', listed, Date.now() + 100, null, ahead);
  assert.ok(Date.now() - started < 400, `the answer came at the deadline, not after every read (${Date.now() - started} ms)`);
  assert.equal(granted.truncated, true);
  assert.equal(granted.late, true, 'a read stopped by the deadline says so, so the picker labels its answer partial (RC11K3-K01-01)');
  assert.ok(granted.names.size > 0 && granted.names.size < TOTAL, `some catalogs read, not all (${granted.names.size})`);
});
