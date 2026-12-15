const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.resolve(__dirname, '../../scripts/live_walk/walk445_parts.mjs')).href);

test('walk445 args: defaults, validation and row order', async () => {
  const P = await load();
  assert.deepEqual(P.parseWalkArgs({ session: '7', out: '/o' }), { phase: 'build', session: '7', uc: '', vp: 'desktop', out: '/o', valueSql: '', warehouse: '' });
  assert.throws(() => P.parseWalkArgs({ out: '/o' }), /--session/);
  assert.throws(() => P.parseWalkArgs({ session: '7' }), /--out/);
  assert.throws(() => P.parseWalkArgs({ session: '7', out: '/o', phase: 'x' }), /--phase/);
  assert.throws(() => P.parseWalkArgs({ session: '7', out: '/o', vp: 'wide' }), /--vp/);
  assert.throws(() => P.parseWalkArgs({ session: '7', out: '/o', 'value-sql': 'select 1' }), /--warehouse/);
  assert.equal(P.ROW_ORDER[P.ROW_ORDER.length - 1], 'R02'); // uninstall last
});

test('walk445 selectors and number reading', async () => {
  const P = await load();
  assert.equal(P.reviewHash('9'), '#/review/9');
  assert.equal(P.buildHash('9', 'uc1'), '#/build/9/uc1');
  assert.equal(P.buildHash('9'), '#/build/9');
  assert.equal(P.cardSelector('A (b)').checkbox, 'Select A (b)');
  assert.ok(P.cardSelector('A').button.test('Build MVP for A') && P.cardSelector('A').button.test('Build MVP'));
  assert.ok(P.confirmName('A (b)').test('Uninstall A (b)'));
  assert.ok(!P.confirmName('A.b').test('Uninstall AxB'));
  assert.equal(P.firstNumber('$1,250,000 per year'), 1250000);
  assert.equal(P.firstNumber('about 3.5 M'), 3.5);
  assert.equal(P.firstNumber('none'), null);
  assert.ok(P.sameValue(1000, 1005));
  assert.ok(!P.sameValue(1000, 1200));
  assert.ok(!P.sameValue(null, 5));
  assert.equal(P.resultLine('R01', 'PASS', 'a\n b'), 'R01 PASS a b');
});

test('REQ-445 --keep skips the R02 uninstall so the laptop phase can run before it', async () => {
  const P = await load();
  assert.equal(P.parseWalkArgs({ session: '7', out: '/o', keep: true }).keep, true);
  assert.equal('keep' in P.parseWalkArgs({ session: '7', out: '/o' }), false);
});

test('REQ-1159 R02 uninstall dialog needs the typed use case id; the App start-error page blocks R03/R04', async () => {
  const P = await load();
  assert.equal(P.confirmId('Uninstall everything\nType AI007UC005 to confirm\nCancel'), 'AI007UC005');
  assert.equal(P.confirmId('no prompt here'), null);
  assert.ok(P.appDown('This App could not start\nThe App answered HTTP 500\nTry again'));
  assert.ok(!P.appDown('Genie Ask a question'));
});
