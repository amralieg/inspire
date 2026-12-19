// REQ-531: the live-walk revoke hook must also revoke (and regrant) SELECT at catalog level,
// because SHOW GRANTS reports inherited catalog grants and the revoke proof fails otherwise.
const test = require('node:test'); const assert = require('node:assert'); const fs = require('node:fs'); const path = require('node:path');
for (const f of ['walk531.mjs', 'walk300_408.mjs']) {
  test(`${f} revokes and regrants SELECT on the catalog`, () => {
    const src = fs.readFileSync(path.join(__dirname, '../../scripts/live_walk', f), 'utf8');
    assert.match(src, /REVOKE SELECT ON CATALOG \$\{CAT\} FROM/);
    assert.match(src, /GRANT SELECT ON CATALOG \$\{CAT\} TO/);
  });
}
