const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { BOOT_GUARD_SCRIPT_HASH } = require('../lib/bootGuardCsp');
const { pageCsp, sameOriginCsp, hostedCsp } = require('../lib/hostedRun');

const GUARD = fs.readFileSync(path.join(__dirname, '..', '..', 'shared', 'bootGuard.js'), 'utf8');
const hashOf = (text) => `sha256-${crypto.createHash('sha256').update(text).digest('base64')}`;

// The inline text is "\n" + bootGuard.js, between <script> and </script>. A guard edit without a build changes this hash and fails here.
test('the CSP hash is the hash of the inline guard text as the build writes it', () => {
  assert.equal(BOOT_GUARD_SCRIPT_HASH, hashOf(`\n${GUARD}`));
});

test('every CSP Inspire emits for an App page allows the guard by hash, and no other inline script', () => {
  const policies = [pageCsp('https://workspace.example.com', '/run/n01-u01-42/'), sameOriginCsp(), hostedCsp('https://workspace.example.com', 'n01-u01-42')];
  for (const policy of policies) {
    const scriptSrc = policy.split(';').find((part) => part.trim().startsWith('script-src'));
    assert.ok(scriptSrc.includes(`'${BOOT_GUARD_SCRIPT_HASH}'`), `script-src carries the guard hash: ${scriptSrc}`);
    assert.ok(!scriptSrc.includes("'unsafe-inline'"), 'no unsafe-inline');
  }
});

function runGuard(failed) {
  const vm = require('node:vm');
  const listeners = {};
  const reloads = [];
  const root = { hasChildNodes: () => false, appendChild() {} };
  const window = { addEventListener: (type, fn) => { listeners[type] = fn; }, location: { reload: () => reloads.push(1) }, setInterval: () => 0, clearInterval() {} };
  const sandbox = { window, document: { getElementById: () => root, body: root, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {}, appendChild() {} }) },
    performance: { getEntriesByType: () => [] }, sessionStorage: { getItem: () => null, setItem() {} }, Date };
  vm.runInNewContext(GUARD, sandbox);
  listeners.error({ target: failed });
  return reloads.length;
}

test('REQ-196: a failed modulepreload or stylesheet link before the app mounts reloads once, and an unrelated element does not', () => {
  assert.equal(runGuard({ tagName: 'LINK', rel: 'modulepreload' }), 1);
  assert.equal(runGuard({ tagName: 'LINK', rel: 'stylesheet' }), 1);
  assert.equal(runGuard({ tagName: 'SCRIPT' }), 1);
  assert.equal(runGuard({ tagName: 'IMG' }), 0);
  assert.equal(runGuard({ tagName: 'LINK', rel: 'icon' }), 0);
});
