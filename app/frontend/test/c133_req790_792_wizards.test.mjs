// REQ-790 (Amr): no currency option in the value wizard, the currency is set once at run level and only shown as a label.
// REQ-792 (Amr): step 1 is business name, currency, optional profile; step 2 is "what would you like to do". Browser proofs: test/ui/c36RunCurrency and d1Req587Shell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { stepsOf, STEP, PATH_DISCOVER, PATH_MATCH } from '../src/lib/startWizard.js';

const root = new URL('../src/', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

test('REQ-790: the value wizard and the Edit value panel only show the currency, no component mounts the picker; the run-level step 1 does', () => {
  for (const f of ['components/CalculateValueDialog.jsx', 'components/ValueEditPanel.jsx', ...walk(join(root, 'components/valueWizard')).map((p) => p.slice(root.length))]) {
    const s = read(f);
    assert.doesNotMatch(s, /<CurrencySelect\b/, `${f} must not render a currency picker`);
    assert.doesNotMatch(s, /import CurrencySelect\b/, `${f} must not import the picker component`);
  }
  assert.match(read('components/CalculateValueDialog.jsx'), /data-run-currency/);
  assert.match(read('pages/LaunchPage.jsx'), /<CurrencySelect id="run-currency"/); // must-keep: the one picker lives on step 1
  // no mounted file imports the dead ValueDrivers picker
  const importers = walk(root).filter((p) => /\.jsx?$/.test(p) && /from ['"][^'"]*\/ValueDrivers(\.jsx)?['"]/.test(readFileSync(p, 'utf8')));
  assert.deepEqual(importers, []);
});

test('REQ-792: step 1 is the business step (name, currency, optional profile) and step 2 is "What would you like to do?"', () => {
  for (const path of [PATH_DISCOVER, PATH_MATCH]) {
    const s = stepsOf(path);
    assert.equal(s[0].id, 'start');
    assert.equal(s[1].id, 'path');
  }
  assert.equal(STEP.path.heading, 'What would you like to do?');
  const launch = read('pages/LaunchPage.jsx');
  assert.match(launch, /Currency for all value figures/);
  assert.match(launch, /Load a saved profile \(optional\)/);
  assert.doesNotMatch(launch.slice(launch.indexOf('Load a saved profile (optional)') - 200, launch.indexOf('Load a saved profile (optional)') + 400), /AlertTriangle|TriangleAlert|text-danger/); // no danger sign on the profile
});
