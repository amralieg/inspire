'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib/appTableLabels');

const tables = (n) => Array.from({ length: n }, (_, i) => ({ fqn: `main.sales.t${i}`, comment: '', columns: [{ name: 'c', type: 'string' }] }));

function run({ count, failTableCall = -1 }) {
  let tableCalls = 0;
  const logs = [];
  const deps = {
    log: (line) => logs.push(line),
    modelNames: async () => ['system.ai.claude-haiku-4-5'],
    listScope: async () => ({ userNamed: {}, catalogs: [{ name: 'main', comment: '' }], schemasOf: async () => [{ name: 'sales' }], tablesOf: async () => tables(count) }),
    callModel: async ({ prompt }) => {
      const lines = [...prompt.matchAll(/^(\d+)\. (\S+)/gm)];
      if (/<p\|d>\|<t\|m\|r\|x>/.test(prompt)) {
        if (tableCalls++ === failTableCall) throw new Error('gateway 503');
        return lines.map(([, n]) => `${n}|p|t`).join('\n');
      }
      return lines.map(([, n]) => `${n}|p`).join('\n');
    },
    run: async () => ({}),
  };
  return { deps, logs };
}

const params = { '02_inspire_database': 'main.inspire', '14_session_id': '7' };

test('REQ-585 item 2 must-fail: a run whose labelling ran out of budget is labelled partial with n of N and says the agent classifies the rest', async () => {
  const { deps, logs } = run({ count: 650, failTableCall: 0 });
  const out = await L.labelBeforeLaunch(params, deps);
  assert.deepEqual([out.partial, out.labelled, out.total], [true, 350, 650]);
  assert.ok(logs.some((l) => /partial, 350 of 650 tables labelled; the agent classifies the rest/.test(l)));
});

test('REQ-585 item 2 must-keep: a fully labelled run is not partial and logs no partial line', async () => {
  const { deps, logs } = run({ count: 650 });
  const out = await L.labelBeforeLaunch(params, deps);
  assert.deepEqual([out.partial, out.labelled, out.total], [false, 650, 650]);
  assert.ok(!logs.some((l) => /partial/.test(l)));
});
