// REQ-165 (P91, D-AUTO): one sentence form for the quality-bar count on every surface, "N of M use cases meet the quality bar",
// built only by qualityBarCountText. Fail-pre: a page that writes its own "N of M ... meet ... bar" sentence fails the source scan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const OWN = join(SRC, 'lib', 'qualityBarWording.js');
// runOutcome.js matches the old wording only to strip it from stored messages (withoutStoredCount), it never writes it.
const STRIPS_OLD = join(SRC, 'lib', 'runOutcome.js');
const HAND_WRITTEN = /\$\{[^}]*\}\s+of\s+\$\{[^}]*\}\s+use cases?\s+(?:found\s+)?meets?\b|\b\d+ of \d+ use cases?\s+(?:found\s+)?meets?\b/;

function sources(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(js|jsx)$/.test(name) ? [path] : [];
  });
}

test('the one sentence reads N of M use cases meet the quality bar, with the mode when the line names it', () => {
  assert.equal(qualityBarCountText(2, 0), '0 of 2 use cases meet your quality bar');
  assert.equal(qualityBarCountText(1, 1), '1 of 1 use case meets your quality bar');
  assert.equal(qualityBarCountText(2, 0, 'Good'), '0 of 2 use cases meet your Good bar');
});

test('no source file writes its own quality-bar count sentence (must-exclude: a hand-written copy fails)', () => {
  const offenders = sources(SRC)
    .filter((path) => path !== OWN && path !== STRIPS_OLD)
    .filter((path) => HAND_WRITTEN.test(readFileSync(path, 'utf8')))
    .map((path) => relative(SRC, path));
  assert.deepEqual(offenders, [], 'a quality-bar count sentence must come from qualityBarCountText');
});

test('the scan itself catches a hand-written copy in the old wording (must-include)', () => {
  assert.ok(HAND_WRITTEN.test('`${passed} of ${total} use cases meet your Good bar`'.replace('meet your Good bar', 'meet the quality bar')));
  assert.ok(HAND_WRITTEN.test('11 of 20 use cases found meet your Good bar'));
});

// RC11K5-K11-01: the Review header and the filter say "the quality bar", never the shorter "your bar" / "the bar" next to it.
test('no surface writes "meet(s) your bar", "meet(s) the bar" or "meets your quality bar" (the one phrase is "the quality bar")', () => {
  const bad = /meets? (?:your|the) bar\b|meets your quality bar/i;
  // The chip ribbon and the docgen ribbon keep "Meets your quality bar": pinned by the PDF/PPTX and chip UI tests (docgen is not edited here).
  const hits = sources(SRC).filter((f) => !/QualityBarChip\.jsx$|docgen/.test(f)).flatMap((file) => readFileSync(file, 'utf8').split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\{?\/\*)/.test(line) && bad.test(line)).map((line) => `${relative(SRC, file)}: ${line.trim().slice(0, 80)}`));
  assert.deepEqual(hits, []);
});

// RC11K5-K11-01: the Review header counts MVPs live from the same server figures as the Overview tab, not a second client count.
test('the Review header MVPs live count reads the run figures the Overview reads', () => {
  const page = readFileSync(join(SRC, 'pages', 'ResultsPage.jsx'), 'utf8');
  assert.match(page, /const runMvpsLive = mvpsLiveCount\(/); // 541f69668 (RC11KF-K11-01): the Overview tiles count the same states
});

// REQ-165 pin: the walk defect was one surface passing the run's mode ("meet your Good bar") and another leaving it out
// ("meet your quality bar") for the same count. Every call outside the helper passes the mode, so both pages read alike.
function callArgs(source) {
  const calls = [];
  for (let at = source.indexOf('qualityBarCountText('); at !== -1; at = source.indexOf('qualityBarCountText(', at + 1)) {
    if (/(?:function|import \{)\s*$/.test(source.slice(Math.max(0, at - 16), at))) continue;
    let depth = 0; let args = 1; let i = at + 'qualityBarCountText('.length;
    for (; i < source.length && depth >= 0; i += 1) {
      const c = source[i];
      if ('([{'.includes(c)) depth += 1; else if (')]}'.includes(c)) depth -= 1; else if (c === ',' && depth === 0) args += 1;
    }
    calls.push(args);
  }
  return calls;
}

test('every page that shows the quality-bar count passes the run mode, so Monitor and Review read the same words', () => {
  const calls = sources(SRC).filter((path) => path !== OWN).flatMap((path) => callArgs(readFileSync(path, 'utf8')).map((args) => [relative(SRC, path), args]));
  for (const page of ['pages/MonitorPage.jsx', 'components/results/RunOutcomeBar.jsx']) assert.ok(calls.some(([file]) => file === page), `${page} shows the count`);
  assert.deepEqual(calls.filter(([, args]) => args < 3), [], 'a call without the mode reads "your quality bar" beside a page that reads "your Good bar"');
});

test('the mode pin itself catches a call that leaves the mode out (must-include)', () => {
  assert.deepEqual(callArgs('x = qualityBarCountText(a.found, a.meets);'), [2]);
  assert.deepEqual(callArgs('x = qualityBarCountText(a.found, f(a, b), a.mode);'), [3]);
});
