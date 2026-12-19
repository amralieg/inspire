// REQ-300: Copy carries only the GRANT statements; the admin heading is short, and no line repeats "Ask your admin".
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyText, grantAsk } from '../src/lib/permissionBus.js';

const GRANT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `owner@example.com`';

test('the copy payload is the GRANT statements only: a reason and a non-grant step never reach the clipboard', () => {
  const permissions = [{
    statements: [GRANT],
    instructions: ['The App inspire-fwa reads main.s.orders directly, so its viewers cannot see that data. A rebuild reads them through the App views.'],
    principal: 'owner@example.com',
    why: 'amr.ali opens the App and reads its data with their own access.',
  }];
  assert.equal(copyText(permissions), `${GRANT};`);
});

test('a dialog with only a non-grant step has nothing to copy', () => {
  assert.equal(copyText([{ statements: [], instructions: ['Rebuild the App.'], principal: 'app' }]), '');
});

test('each statement is copied on its own line, each ending with a semicolon, across every grantee', () => {
  const permissions = [
    { statements: [GRANT], principal: 'a@x.com' },
    { statements: ['GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `admins`;'], principal: 'admins' },
  ];
  assert.equal(copyText(permissions), `${GRANT};\nGRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO \`admins\`;`);
});

test('a required grant has a short heading for its grantee, never the repeated Ask your admin sentence', () => {
  assert.equal(grantAsk({ statements: [GRANT], principal: 'owner@example.com' }), 'For owner@example.com');
  assert.equal(grantAsk({ statements: [GRANT] }), 'For your admin');
  assert.doesNotMatch(grantAsk({ statements: [GRANT], principal: 'x' }), /Ask your admin/);
});

// AUTO-4: folder Share and CLI steps copy on their own (Copy steps), apart from the GRANT statements (Copy).
import { copyStepsText } from '../src/lib/permissionBus.js';

test('Copy steps copies the steps only: the Share step and the CLI line, never a GRANT or a plain note', () => {
  const permissions = [{
    statements: [GRANT],
    steps: ['In Workspace, open /Workspace/x > Share, add app with Can Edit', "databricks api patch /api/2.0/permissions/directories/1 --json '{}'"],
    instructions: ['A rebuild reads them through the App views.'],
    principal: 'app',
  }];
  assert.equal(copyStepsText(permissions), permissions[0].steps.join('\n'));
  assert.equal(copyStepsText([{ statements: [GRANT], principal: 'app' }]), '');
});

// REQ-597-A9/A10, RC5-SEC-01: the heading names the App by its name, never its id; the grants group by grantee and schema.
import { groupGrants } from '../src/lib/permissionBus.js';
import { viewerRows, tableRows, appReadsName } from '../src/lib/implementWizard.js';

const UUID = '37572bbd-9a36-4dc7-afe0-916aaf41041e';
const sel = (t) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`${t}\` TO \`${UUID}\``;
const meta = (t) => `GRANT READ METADATA ON TABLE \`c\`.\`s\`.\`${t}\` TO \`${UUID}\``;

test('A9: the heading names the App by its name when the payload carries it, never the bare id', () => {
  assert.equal(grantAsk({ statements: [GRANT], principal: UUID, principal_name: 'the Inspire App (inspire-rc2g)' }), 'For the Inspire App (inspire-rc2g)');
  assert.equal(grantAsk({ statements: [GRANT], principal: UUID }), `For ${UUID}`);
});

test('A10: a viewer row carries the table owner, so the line names the owner instead of your admin', () => {
  const rows = viewerRows({ tables: [{ table: 'c.s.t', owner: 'data_team', grants: ['GRANT SELECT ON TABLE `c`.`s`.`t` TO `bob@x.com`'] }] });
  assert.equal(rows[0].owner, 'data_team');
});

test('SEC-01: 2 tables give one USE CATALOG, one USE SCHEMA and one line per table, grouped under the schema heading', () => {
  const statements = ['GRANT USE CATALOG ON CATALOG `c` TO `' + UUID + '`', 'GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `' + UUID + '`',
    sel('a'), meta('a'), sel('b'), meta('b')];
  assert.deepEqual(groupGrants(statements), [{ schema: 'c.s', level: ['USE CATALOG', 'USE SCHEMA'], tables: [{ name: 'a', privileges: ['SELECT', 'READ METADATA'] }, { name: 'b', privileges: ['SELECT', 'READ METADATA'] }] }]);
});

test('SEC-01: SELECT on the schema shows once for the schema, with no per-table lines', () => {
  const got = groupGrants(['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `x`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `x`']);
  assert.deepEqual(got, [{ schema: 'c.s', level: ['USE SCHEMA', 'SELECT'], tables: [] }]);
});

// RC6-BLD-05: views named alike in person copy ("this use case's working copy of its data") give one line per viewer, not one per view.
test('RC6-BLD-05: viewerRows and tableRows give one row per viewer and shown name, however many working views the App reads', () => {
  const view = (n) => `amr_cat._inspire.uc_${n}__implement_scope`;
  const grants = (t) => ['admins', 'users'].map((who) => `GRANT SELECT ON TABLE \`amr_cat\`.\`_inspire\`.\`${t.split('.')[2]}\` TO \`${who}\``);
  const reads = { tables: [view(1), view(2), view(3), 'amr_cat._inspire.uc_out_reasons'].map((table) => ({ table, owner: '', grants: grants(table) })) };
  assert.deepEqual(viewerRows(reads).map((r) => `${r.viewer}|${appReadsName(r.table)}`),
    ["admins|this use case's working copy of its data", "users|this use case's working copy of its data",
      'admins|amr_cat._inspire.uc_out_reasons', 'users|amr_cat._inspire.uc_out_reasons']);
  assert.equal(tableRows(reads).filter((r) => appReadsName(r.table).startsWith('this use case')).length, 1);
});

test('REQ-300: a grant carried by two permission entries is copied and requested once', async () => {
  const { statementsOf } = await import('../src/lib/accessRequestText.js');
  const permissions = [
    { statements: [GRANT, 'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `owner@example.com`'], principal: 'owner@example.com' },
    { statements: [GRANT], principal: 'owner@example.com' },
  ];
  assert.equal(copyText(permissions).split('\n').length, 2);
  assert.equal(statementsOf(permissions).length, 2);
});

// REQ-300: the access check answering late folds Advanced by itself; a person who clicks Copy keeps it open, so Copied stays visible.
import fs from 'node:fs';
const DIALOG = fs.readFileSync(new URL('../src/components/PermissionRequired.jsx', import.meta.url), 'utf8');
const body = (name) => { const i = DIALOG.indexOf(`const ${name} = async`); return DIALOG.slice(i, DIALOG.indexOf('\n  };', i)); };

test('clicking Copy or Copy steps pins Advanced open so a late access-check answer cannot hide the Copied state', () => {
  assert.match(body('copy'), /setAdvancedState\(true\)/);
  assert.match(body('copySteps'), /setAdvancedState\(true\)/);
});
