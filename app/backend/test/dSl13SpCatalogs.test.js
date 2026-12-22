// D-SL-13 (REQ-420): Inspire finds catalogs from the service principal's own grants, never from the installer's pick (INSPIRE_DATA_CATALOGS).
// Runs the real spGrantedCatalogs; the planted must-fail is a temp copy that asks for every privilege even where the principal holds it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const REAL = require.resolve('../lib/spCatalogs');

const SP = 'sp-app-id';
const GRANTS = { cat_full: ['USE_CATALOG', 'SELECT', 'READ_METADATA'], cat_partial: ['USE_CATALOG'] };
const reply = (body) => ({ ok: true, status: 200, text: async () => JSON.stringify(body) });
const dbFetch = async (host, token, p) => {
  if (p.includes('/effective-permissions/catalog/')) {
    const name = decodeURIComponent(p.split('/effective-permissions/catalog/')[1].split('?')[0]);
    return reply({ privilege_assignments: [{ principal: SP, privileges: (GRANTS[name] || []).map((privilege) => ({ privilege })) }] });
  }
  if (p.includes('/catalogs')) return reply({ catalogs: Object.keys(GRANTS).map((name) => ({ name })) });
  throw new Error(`unexpected ${p}`);
};

function mutantModule() {
  const src = fs.readFileSync(REAL, 'utf8');
  const marker = '.filter(([privilege]) => !held.has(privilege.replace(/ /g, \'_\')))';
  assert.ok(src.includes(marker), 'the real module keeps only the privileges the principal lacks');
  const planted = src.replace(marker, '.filter(() => true)').replace(/require\('\.\//g, `require('${path.dirname(REAL)}/`);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dsl13-')), 'spCatalogs.js');
  fs.writeFileSync(file, planted);
  return require(file);
}

const lacking = (got, name) => got.names.get(name).missing.map((s) => s.replace(/ ON .*/, '').replace('GRANT ', ''));

test('D-SL-13: the offered catalogs are the principal\'s own, whatever the installer picked, and a partly granted one names only what it lacks', async () => {
  process.env.INSPIRE_DATA_CATALOGS = 'only_the_installer_pick';
  try {
    const got = await require(REAL).spGrantedCatalogs(dbFetch, 'https://ws.example', 'sp-tok', SP);
    assert.deepEqual([...got.names.keys()].sort(), ['cat_full', 'cat_partial']);
    assert.deepEqual(lacking(got, 'cat_full'), []);
    assert.deepEqual(lacking(got, 'cat_partial'), ['SELECT', 'READ METADATA']);
  } finally {
    delete process.env.INSPIRE_DATA_CATALOGS;
  }
});

test('D-SL-13 must-fail: a copy that asks for held privileges too is caught by the same check', async () => {
  const got = await mutantModule().spGrantedCatalogs(dbFetch, 'https://ws.example', 'sp-tok', SP);
  assert.notDeepEqual(lacking(got, 'cat_full'), []);
});
