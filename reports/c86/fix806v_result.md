# fix806v: REQ-806 regex fix, third round (source and tests commit 60203da88 on fix/c96_fix806v, base dc5b9f414)

Design: one linear strip, app/shared/sentenceStrip.mjs. A sticky sentence regex is tried only where a match can start (text start, after [.!?\n], or the end of the previous match) and a tag only at "[". That gives the same output as the pre-REQ-806 global replace, and each sentence is read a bounded number of times. Used at all 3 sentence sites (backend UNKNOWN_SENTENCE, docText MARKER_SENTENCE plus MARKER_TAG, docText SCHEMA_RE). SCHEMA_AT_RE gets the (?<!\s) prefix. Closing grep (app/backend, app/frontend/src, app/shared, no tests, dist or node_modules): [^.!?\n]* appears only in the 3 sticky regexes, which run through stripSentences, and the only leading \s* has the (?<!\s) guard.
Differential check against the dev (dc5b9f414^) regexes: 0 of 200000 random generated docs differ, backend and docText both.

item1 PASS backend strip removes both consecutive marker sentences ("... Keep this." gives "Keep this."). New test c806ReviewLoadTime #6 fails on dc5b9f414 and passes on 60203da88
item2 PASS docText strips the marker after an [ASSUMPTION] tag (" Rest.") and the second marker sentence. New test rc5_stratDoc #6 fails on dc5b9f414 and passes on 60203da88
item3 PASS SCHEMA_AT_RE is linear. The 100 KB whitespace schema case took 3812 ms on dc5b9f414 (test #7 FAIL) and about 1 ms on 60203da88. Backend 100 KB whitespace plus 20 KB tail test #7 fails on dc5b9f414 and passes on 60203da88
tests PASS local: c806ReviewLoadTime.test.js 7/7, rc5_stratDoc.test.mjs 7/7, noCompanyNames 9/9. c29Infog4Holdout and c29Infog3p2: 3 Chromium layout failures, identical with and without the change (local env). Notebook cmp OK, bundle no diff, no UI build needed (no dist in the commit)
ci WAITING GitHub Actions ci.yml workflow_dispatch on fix/c96_fix806v, run 49958008532 (https://github.com/amralieg/inspire/actions/runs/49958008532)
D-33: created no App, job, alert, dashboard or Genie space. Skipped: nothing destructive
Cherry-pick: 60203da88 (one commit, 5 files: 3 source, 2 tests, nothing under dist/ or reports/). Not merged
WAITING 49958008532 coordinator: check ci run is green, then Opus review and cherry-pick 60203da88 onto dev and regenerate dist
