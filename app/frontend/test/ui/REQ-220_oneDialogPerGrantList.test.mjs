import test from 'node:test';
import assert from 'node:assert/strict';
import { raisePermissions, subscribePermissions } from '../../src/lib/permissionBus.js';

const grant = (n) => ({ statements: [`GRANT SELECT ON TABLE \`main\`.\`s\`.\`t${n}\` TO \`app-sp\``], principal: 'app-sp' });

test('REQ-220: two different grant lists raised before the host mounts open one dialog holding both, and a repeat adds nothing', () => {
  raisePermissions([grant(1)]);
  raisePermissions([grant(2)]);
  raisePermissions([grant(2)], {}, { explicit: true });
  const opened = [];
  const off = subscribePermissions((permissions) => opened.push(permissions));
  assert.equal(opened.length, 1, 'one dialog');
  assert.deepEqual(opened[0].map((p) => p.statements[0].match(/t(\d)/)[1]), ['1', '2'], 'both grants once');
  off();
});

test('REQ-220: a grant list already open stays one dialog when the same list is raised again (must-keep)', () => {
  const opened = [];
  const off = subscribePermissions((permissions, extra, opts) => opened.push({ permissions, opts }));
  raisePermissions([grant(3)]);
  raisePermissions([grant(3)]);
  assert.equal(opened.length, 2);
  assert.equal(opened[1].opts?.quiet, true, 'the repeat is quiet, it opens nothing');
  off();
});
