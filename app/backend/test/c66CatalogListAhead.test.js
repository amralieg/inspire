// REQ-471: a metastore with hundreds of catalogs lists them ~60 per page, one page after the other. The App's grant reads must overlap that
// listing (start with each page), not wait for the last page: the Data step otherwise sat on "Loading your catalogs" for ~30 s.
const test = require('node:test');
const assert = require('node:assert/strict');
const { listCatalogs } = require('../lib/ucReads');
const { spGrantedCatalogs, readAhead, visibleCatalogNames } = require('../lib/spCatalogs');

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

// REQ-471: Unity Catalog throttles effective-permissions reads (429), so a principal is asked only about the catalogs its own token lists.
test('the App principal is asked only about the catalogs it can list; the others are unreadable without a read (REQ-471)', async () => {
  const log = [];
  const base = fakeUc(log);
  const dbFetch = async (host, token, path) => {
    const url = new URL(path, 'https://h');
    if (token === 'sp-token' && url.pathname.endsWith('/catalogs')) {
      return new Response(JSON.stringify({ catalogs: [{ name: 'cat_3' }, { name: 'cat_200' }] }), { status: 200 });
    }
    return base(host, token, path);
  };
  const visible = visibleCatalogNames(dbFetch, 'h', 'sp-token');
  const ahead = readAhead(dbFetch, 'h', 'sp-token', 'sp', 16, visible);
  const listed = await listCatalogs(dbFetch, 'h', 'person-token', { onPage: ahead.onPage });
  const granted = await spGrantedCatalogs(dbFetch, 'h', 'sp-token', 'sp', listed, 0, null, ahead);
  assert.equal(granted.names.size, TOTAL);
  assert.equal(log.filter((l) => l === 'held').length, 2, 'one read per catalog the principal lists');
  assert.equal(granted.names.get('cat_3').inspireReadable, true);
  assert.equal(granted.names.get('cat_4').inspireReadable, false);
  assert.ok(granted.names.get('cat_4').missing.length > 0, 'the grants an unlisted catalog lacks are still named');
});
