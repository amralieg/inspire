import test from 'node:test';
import assert from 'node:assert/strict';
import { copyText, sentencesOnce } from '../src/lib/permissionBus.js';

const G = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp`';

test('Copy takes only the GRANT statements, once each, never the prose beside them', () => {
  const permissions = [
    { statements: [G, 'The App reads main.s.orders directly. Rebuild it, then click Try again.'] },
    { statements: [`${G};`, 'grant use schema on schema `main`.`s` to `app-sp`'] },
  ];
  assert.equal(copyText(permissions), `${G};\ngrant use schema on schema \`main\`.\`s\` to \`app-sp\`;`);
});

test('the dialog says each sentence once and drops the extra ask-your-admin lines', () => {
  const got = sentencesOnce([
    'The App cannot read main.s.orders. Ask your admin to grant it.',
    'The App cannot read main.s.orders. A rebuild reads it through the App views.',
    'Ask your Databricks admin for access.',
  ]);
  assert.deepEqual(got, ['The App cannot read main.s.orders.', 'A rebuild reads it through the App views.']);
  assert.deepEqual(sentencesOnce(['Keep this line.']), ['Keep this line.']);
});
