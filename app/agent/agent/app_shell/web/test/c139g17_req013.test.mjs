// REQ-013 (c139g17): how to measure, the target and how each number is calculated are all in Settings > Measurement.
// Reads the real Page.jsx and Settings.jsx call sites; plants a mutation per part and shows it caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KPI_TARGET, MEASURES } from '../src/impact.js';

const PAGE = fs.readFileSync(new URL('../src/Page.jsx', import.meta.url), 'utf8');
const SETTINGS = fs.readFileSync(new URL('../src/Settings.jsx', import.meta.url), 'utf8');
const SERVER = fs.readFileSync(new URL('../../server/shell_core.py', import.meta.url), 'utf8');

const block = (src) => (src.match(/<SettingGroup id="measurement"[\s\S]*?<\/SettingGroup>/) || [''])[0];
// The three parts: how it is measured, the target, how each number is calculated.
const parts = (page, settings, server) => ({
  measured: /promised\?\.estimate[\s\S]*<MoneyRule/.test(block(page)),
  target: /s\.group === 'measurement'/.test(settings) && /"group": "measurement"/.test(server) && /kpiGapLine/.test(block(page)),
  calculated: /MEASURES\.map/.test(block(page)) && /measure-formulas/.test(block(page)),
});

test('REQ-013 must-keep: Settings > Measurement carries how it is measured, the target and the formulas', () => {
  assert.deepEqual(parts(PAGE, SETTINGS, SERVER), { measured: true, target: true, calculated: true });
  assert.equal(KPI_TARGET, 'kpi_target_value');
  assert.ok(MEASURES.length >= 4 && MEASURES.every((m) => m.label && m.formula));
});

test('REQ-013 must-fail: moving any part out of Measurement is caught', () => {
  const noFormulas = PAGE.replace(/<dl className="measure-formulas">[^\n]*\n/, '');
  assert.notEqual(noFormulas, PAGE);
  assert.equal(parts(noFormulas, SETTINGS, SERVER).calculated, false);
  const noMoney = PAGE.replace('<Suspense fallback={null}><MoneyRule pageId={page.id} /></Suspense>', '');
  assert.notEqual(noMoney, PAGE);
  assert.equal(parts(noMoney, SETTINGS, SERVER).measured, false);
  const noTarget = SETTINGS.replace("s.group === 'measurement'", "s.group === 'elsewhere'");
  assert.notEqual(noTarget, SETTINGS);
  assert.equal(parts(PAGE, noTarget, SERVER).target, false);
});
