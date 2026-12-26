// REQ-780 (c139g17): no ROI box anywhere in the App or the value wizard ("I never asked for an ROI box, remove this"; Amr 2026-12-04: remove it from the app too).
// Scans every user-visible line of the frontend and App-shell sources; a planted ROI box is caught.
// Known, reported to the coordinator, not changed here: KindParts.jsx effect cards print an 'ROI' row for a measured-effect column (a data column, not a box on a card or the Results header).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = [new URL('../src/', import.meta.url), new URL('../../agent/agent/app_shell/web/src/', import.meta.url)].map((u) => u.pathname);
// Only this one measured-effect line is exempt (its label and value come from the data column cols.roi); every other ROI line, in KindParts.jsx too, is an offender.
const ALLOWED_LINE = { 'KindParts.jsx': "<div><dt>{cols.roi?.label || 'ROI'}</dt><dd>{shown(cols.roi || { format: 'percent' }, row.roi)}</dd></div>" };
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.(jsx?|mjs)$/.test(e.name) && !e.name.startsWith('_c139g17_') ? [path.join(dir, e.name)] : []));
const visible = (text) => text.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\s\/\/.*$/, ''));
const roiLines = (text) => visible(text).filter((l) => /\bROI\b|return on investment/i.test(l));
const unallowed = (file, text) => roiLines(text).filter((l) => l.trim() !== ALLOWED_LINE[path.basename(file)]);
const offenders = (list) => list.filter(([file, text]) => unallowed(file, text).length);
const ALL = ROOTS.flatMap(files).map((f) => [f, fs.readFileSync(f, 'utf8')]);

test('REQ-780 must-keep: no source of the App or the value wizard shows an ROI box or ROI text', () => {
  assert.ok(ALL.length > 100, 'the scan covers the sources');
  assert.deepEqual(offenders(ALL).map(([f]) => path.relative(ROOTS[0], f)), []);
  const box = ALL.find(([f]) => f.endsWith('components/ValueBox.jsx'));
  assert.ok(box && roiLines(box[1]).length === 0);
});

test('REQ-780 must-fail: a planted ROI box in the value box, or an Expected ROI card, is caught', () => {
  const box = ALL.find(([f]) => f.endsWith('components/ValueBox.jsx'));
  const planted = [...ALL.filter((x) => x !== box), [box[0], `${box[1]}\nconst a = <div className="roi-box"><dt>ROI</dt></div>;`]];
  assert.deepEqual(offenders(planted).map(([f]) => path.basename(f)), ['ValueBox.jsx']);
  const expected = [...ALL, ['/x/Results.jsx', "const label = 'Expected ROI';"]];
  assert.deepEqual(offenders(expected).map(([f]) => path.basename(f)), ['Results.jsx']);
});

test('REQ-780 KindParts.jsx: only the one measured-effect data line is exempt; any other ROI line there is caught (must-keep and must-fail)', () => {
  const kind = ALL.find(([f]) => f.endsWith('app_shell/web/src/KindParts.jsx'));
  assert.ok(kind, 'KindParts.jsx is scanned');
  assert.equal(roiLines(kind[1]).filter((l) => l.trim() === ALLOWED_LINE['KindParts.jsx']).length, 1, 'must-keep: the measured-effect line is present once and exempt');
  assert.deepEqual(unallowed(kind[0], kind[1]), [], 'must-keep: no other ROI line in KindParts.jsx');
  const planted = [...ALL.filter((x) => x !== kind), [kind[0], `${kind[1]}\nconst card = <div className="roi-box"><dt>ROI</dt></div>;`]];
  assert.deepEqual(offenders(planted).map(([f]) => path.basename(f)), ['KindParts.jsx'], 'must-fail: an ROI box added to KindParts.jsx is caught');
});
