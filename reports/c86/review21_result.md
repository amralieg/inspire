# review21: Opus re-review of REQ-806 regex fix (dc5b9f414 on fix/c96_fix806t_land vs dev bdf54958f)

Checked against review20 Part B items 1, 2, 4. No App, job, alert, dashboard or Genie space created. 3000 ms bar not moved; no decided test edited.

R1 PASS lookbehind (?<=^|[.!?\n]) at all 3 sites: backend/stripAiDisclaimer.js:21 UNKNOWN_SENTENCE, frontend/src/lib/docgen/docText.js:10 MARKER_RE and :23 SCHEMA_RE. Closing grep over app/backend, app/frontend/src, app/shared (no tests, no node_modules): no leading [^.!?\n]* without the lookbehind, and 0 matches for the old (?<=^|[.!?\n]\s*)
R2 PASS fail-old/pass-new: on 8de2e927a source, c806ReviewLoadTime.test.js EXIT 1 (20 KB whitespace case 565 ms) and rc5_stratDoc.test.mjs EXIT 1 (2838 ms); on dc5b9f414 both EXIT 0, 5/5 pass each
R3 FAIL "well under 500 ms": backend strip case 0.4 ms, but the docText case takes 280 ms (2 calls of ~150 ms). 140 ms of each call is SCHEMA_AT_RE (/\s*\b(?:in|from|...)/), which is still quadratic on a whitespace run: 20 KB = 139 ms, 100 KB = 3523 ms. Same class as REQ-806, missed in review20
R4 FAIL output on normal docs unchanged: UNKNOWN_SENTENCE ends in \s*, so after one marker sentence is removed the next one is no longer "after [.!?\n]" and is left in. "Col A is UNKNOWN_FROM_METADATA. Col B is UNKNOWN_FROM_METADATA. Keep this." gives "Keep this." on dev and 8de2e927a, but "Col B is UNKNOWN_FROM_METADATA. Keep this." on dc5b9f414 (383 of 1705 generated cases differ from 8de). MARKER_RE (both 8de2e927a and dc5b9f414): "[ASSUMPTION: 5%] Revenue UNKNOWN FROM METADATA. Rest." strips the sentence on dev but keeps it after the fix, because the tag branch eats the trailing space (130 of 1210 cases differ from dev). SCHEMA_RE: 0 differences
R5 PASS commit contents: 4 files (2 source, 2 tests), 0 paths under dist/ or reports/
R6 PASS cherry-pick: dc5b9f414's parent is current origin/dev bdf54958f; git merge-tree is clean
R7 NOT RUN full CI script suite after the cherry-pick: the brief allows 3 test files per local run and the verdict is CHANGES; the coordinator runs it on serverless after the next round
R8 NOT CONFIRMED dist only changes docText chunks: a local vite build is deterministic (dev built twice: 0 diff), the new regex shows up in the index chunk as new RegExp("(?<=^|[.!?\\n])..."), but the dc5 rebuild also renames minified identifiers in index-*.js and inlines the commonjs helpers in index.es-*.js. Diff it again after the fix
Dist regen command (on dev after the cherry-pick): cd app/frontend && npm ci && npm run build && cd ../.. && git add -A app/frontend/dist && git commit -m "app: REQ-806 regenerate frontend dist ..."

## Verdict: CHANGES
1. stripAiDisclaimer.js UNKNOWN_SENTENCE: let a start be at ^, right after [.!?\n], or at the first non-space after [.!?\n] plus whitespace. That is still linear because the (?=\S) check runs first and rules out every position inside a whitespace run:
   /(?:(?<=^|[.!?\n])|(?=\S)(?<=[.!?\n]\s*))[^.!?\n]*\bUNKNOWN[_ ]FROM[_ ]METADATA\b[^.!?\n]*[.!?]?\s*/g
   Evidence: 0 of 1705 cases differ from 8de2e927a, the 20 KB whitespace case runs in 0.3 ms and 200 KB in 1.9 ms. Add the two-consecutive-marker-sentences case to c806ReviewLoadTime.test.js (it fails on dc5b9f414).
2. docText.js MARKER_RE: split it into the ASSUMPTION tag replace followed by the sentence replace with the item 1 lookbehind (no trailing \s*). Evidence: 0 of 1210 cases differ from dev. SCHEMA_AT_RE: prefix it with (?<!\s), giving 0 of 252 cases different, 0.6 ms at 100 KB (it was 3523 ms). In rc5_stratDoc.test.mjs add a test for a tag followed by a marker sentence, plus a 100 KB whitespace run before " x.y schema" under the same 500 ms bar. Both fail on dc5b9f414.
3. Still land source and tests only, as one commit on dev with no dist and no reports. Then regenerate dist with the command above and confirm that the identifier-normalised diff touches only the docText regexes.

DONE 0b2274fcf
