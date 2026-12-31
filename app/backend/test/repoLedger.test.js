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

// REQ-671: an AMBER on an explicit owner ask is re-queued the same day; same-path and streaming checks run behaviour, not text presence.
test('CLAUDE.md live-walk section requires a same-day re-queue on AMBER and behaviour checks (DOM diff, timing)', () => {
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s3 = claude.split(/^### Live walks/m)[1].split(/^## /m)[0];
  assert.match(s3, /REQ-671/);
  assert.match(s3, /AMBER/);
  assert.match(s3, /re-queue/);
  assert.match(s3, /same day/);
  assert.match(s3, /DOM/);
  assert.match(s3, /timing/);
  assert.match(s3, /not text presence/);
  assert.match(s3, /REQ-461/, 'must-keep: the built-App check stays');
});
