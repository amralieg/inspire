// REQ-530 umbrella (Amr: "huge blob of text I need to read, then act, without any graph ... I want the user to LOVE THE APP").
// PRESENT: the drawer's first thing is a picture, not a wall of text, and every technique has a short picture-backed explainer.
// Runs the code path (story.js + explainers.js), plus a planted wall-of-text that the contract must reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storyOf, leadWords, WORDS_BEFORE_CHART } from '../src/story.js';
import { explainerFor, TEMPLATES } from '../src/explainers.js';

const words = (t) => (String(t || '').match(/\S+/g) || []).length;
const kinds = JSON.parse(readFileSync(new URL('../../kinds.json', import.meta.url), 'utf8'));
const KIND_IDS = [...new Set(Object.values(kinds.technique_kind))];
const BLOB = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} explains the situation in far too many words for anyone to read.`).join(' ');
const RECORD = { price_effect: 100, volume_effect: 1832 };

// The umbrella contract: a picture exists, and the words before it fit the budget.
function assertPicturesFirst(story, lead) {
  assert.ok(story.bridge && story.bridge.parts.length >= 1, 'the story carries a chart (bridge) to draw');
  assert.ok(words(`${story.headline.text} ${lead}`) <= WORDS_BEFORE_CHART, `at most ${WORDS_BEFORE_CHART} words before the first chart`);
}

test('must-keep: a record becomes a bridge picture and a long explanation is clipped to the word budget', () => {
  const story = storyOf(RECORD, { story: {} }, null, []);
  assert.equal(story.bridge.total, 1932);
  assertPicturesFirst(story, leadWords(BLOB, words(story.headline.text)));
});

test('must-fail: a planted wall of text before the chart is rejected', () => {
  const story = storyOf(RECORD, { story: {} }, null, []);
  assert.throws(() => assertPicturesFirst(story, BLOB), /at most 40 words/);
  assert.throws(() => assertPicturesFirst({ ...story, bridge: null }, 'short'), /carries a chart/);
});

test('must-keep: every technique kind has a short explainer backed by a picture template', () => {
  assert.ok(KIND_IDS.length >= 30, `kinds read from kinds.json (${KIND_IDS.length})`);
  for (const kind of KIND_IDS) {
    const e = explainerFor(kind);
    assert.ok(e && TEMPLATES.includes(e.template), `${kind} has a picture template`);
    assert.ok(words(e.what) <= 20 && words(e.why) <= 20, `${kind} stays short`);
  }
});
