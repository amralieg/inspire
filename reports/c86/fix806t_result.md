# fix806t result (REQ-806, review20 Part B changes)

1 PASS lookbehind (?<=^|[.!?\n]) at all 3 sites (backend/stripAiDisclaimer.js UNKNOWN_SENTENCE, frontend/src/lib/docgen/docText.js MARKER_RE and SCHEMA_RE); closing grep for the lookbehind with \s* in backend, frontend/src, shared: no match. New tests (20 KB whitespace run + 20 KB marker sentence, 500 ms bar) in c806ReviewLoadTime.test.js and rc5_stratDoc.test.mjs: on 8de2e927a code FAIL (strip 616 ms, docText 2914 ms), after fix pass (c806ReviewLoadTime + rc5_stratDoc + resultsRoutes 19 pass / 0 fail)
2 PASS land branch fix/c96_fix806t_land = one commit dc5b9f414 on origin/dev bdf54958f: 4 files (stripAiDisclaimer.js, docText.js, c806ReviewLoadTime.test.js, rc5_stratDoc.test.mjs), no dist, no reports; premerge-check (repoRoot + noCompanyNames) 13 pass / 0 fail; agent notebook cmp and bundle leave no diff. Full CI not run here (3-file limit): coordinator runs it on serverless
4 PASS cherry-pick: dc5b9f414 only (it already contains db43b9051 and the source/test part of 76e9f14b9); regenerate dist on dev after merge
3 n/a not mine (fix806r rebase)

No App, job, alert, dashboard or Genie space created. Bar of 3000 ms unchanged; no decided test edited (two tests appended).

DONE dc5b9f414
