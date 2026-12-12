// REQ-C47-CUJ-B-BUG-15 (gaterc): money-leak check for translated files. Run: node leaks_test.mjs
import assert from 'node:assert/strict';
import { moneyLeaks } from './docsx_files.mjs';
let fails = 0; const t = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { fails++; console.log('FAIL', n, e.message); } };
t('Arabic suffix US$ followed by a row or slide number is not a leak', () => assert.deepEqual(moneyLeaks('ar', 'Production 75   US$ 2 AI127UC0 | 75 ألف US$\n29'), []));
t('English prefix $ in Arabic is a leak', () => assert.deepEqual(moneyLeaks('ar', 'القيمة $25 و $ 3'), ['$2', '$ 3']));
t('English compact $25.4M is a leak in every language', () => assert.deepEqual(moneyLeaks('ja', 'x $25.4M y'), ['$25.4M']));
t('French suffix $US is not a leak', () => assert.deepEqual(moneyLeaks('fr', '4,3 k $US 12'), []));
process.exit(fails ? 1 : 0);
