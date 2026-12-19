'use strict';
// chunk_04_1 (REQ-701): the repo ledger copy is current and the release flow republishes it. Written first, fails on the base.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..', '..');

test('the published ledger carries the latest asks and the release flow republishes it', () => {
  const ledger = fs.readFileSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md'), 'utf8');
  assert.match(ledger, /^\| REQ-701 /m);
  assert.match(ledger, /^\| REQ-671 /m);
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s4 = claude.split(/^## 4\. /m)[1].split(/^## /m)[0];
  assert.match(s4, /ledger_publish\.py/);
});

// REQ-461: the built-App check is Apps API plus the browser walk (number vs SQL), not curl with a token.
test('CLAUDE.md live-walk section names the Apps API check and the number-vs-SQL browser check', () => {
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s3 = claude.split(/^### Live walks/m)[1].split(/^## /m)[0];
  assert.match(s3, /REQ-461/);
  assert.match(s3, /databricks apps get/);
  assert.match(s3, /RUNNING/);
  assert.match(s3, /SQL/);
  assert.match(s3, /Never check with curl and a token/);
});

// REQ-AUD-16: the final live walk is the last step before a build goes to the owner, after every feature and bug is done.
test('CLAUDE.md live-walk section makes the live walk the last step before handing to the owner', () => {
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s3 = claude.split(/^### Live walks/m)[1].split(/^## /m)[0];
  assert.match(s3, /REQ-AUD-16/);
  assert.match(s3, /last (thing|step) before (you )?hand/i);
  assert.match(s3, /every feature and bug/i);
});

// REQ-AUD-17: what an ETA means lives in the repo rule file.
test('CLAUDE.md live-walk section states what an ETA means', () => {
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s3 = claude.split(/^### Live walks/m)[1].split(/^## /m)[0];
  assert.match(s3, /REQ-AUD-17[^\n]*deployed live, every scenario tested and all green/);
  assert.match(s3, /unknown with the missing input/);
});

// REQ-0961: the installer missed-grant recurrence is logged as an issue with an honest severity (not a feature row).
test('REQ-0961 is published as an issue row with a severity', () => {
  const ledger = fs.readFileSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md'), 'utf8');
  const rows = ledger.split('\n').filter((l) => l.startsWith('| REQ-0961 |'));
  assert.equal(rows.length, 1);
  const cells = rows[0].split('|').map((c) => c.trim());
  assert.match(cells[3], /missed-grant/);
  assert.equal(cells[cells.length - 3], 'issue');
  assert.match(cells[cells.length - 2], /^(Critical|High|Medium|Low|Very Low)$/);
});
