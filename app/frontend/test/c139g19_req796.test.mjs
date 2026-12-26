// REQ-796: after a request is sent, Try again sits next to Request access in the permission dialog.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const real = fs.readFileSync(new URL('../src/components/PermissionRequired.jsx', import.meta.url), 'utf8');

// The list of broken expectations for a PermissionRequired source, empty when the ask holds.
const broken = (src) => {
  const at = src.indexOf('const buttons = (');
  const block = at < 0 ? '' : src.slice(at, src.indexOf('onStart &&', at));
  const lines = block.split('\n');
  const ask = lines.findIndex((l) => /data-request-access=""/.test(l));
  const again = lines.findIndex((l) => />Try again<\/button>/.test(l));
  const out = [];
  if (ask < 0) out.push('no Request access button');
  if (again < 0) out.push('no Try again button');
  if (ask >= 0 && again >= 0 && again - ask !== 1) out.push('Try again is not beside Request access');
  if (again >= 0 && !/phase === 'sent' \? PRIMARY : BUTTON/.test(lines[again])) out.push('Try again is not promoted once the request is sent');
  if (ask >= 0 && !/onClick=\{requestAccess\}/.test(lines[ask])) out.push('Request access does not send');
  if (again >= 0 && /requestAccess/.test(lines[again])) out.push('Try again sends a request');
  return out;
};

test('must-fail: a footer with no Try again, or one that sends a request, is caught', () => {
  assert.ok(broken(real.split('\n').filter((l) => !/onRetry \|\| /.test(l)).join('\n')).includes('no Try again button'));
  assert.ok(broken(real.replace('onClick={onRetry || (() => recheck(statementObjects(asked)))}', 'onClick={requestAccess}')).includes('Try again sends a request'));
});

test('must-keep: the real footer shows Request access then Try again side by side, Try again only re-checking', () => {
  assert.deepEqual(broken(real), []);
});
