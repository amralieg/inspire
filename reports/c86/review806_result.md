# review806 (Opus diff review of fix db43b9051, REQ-806 High C94-806-LOAD-SLOW)
VERDICT: CHANGES (2 items). Do not merge as is.
CHECKS
- fail-first: c806ReviewLoadTime.test.js on dev strip code: 1 pass, 2 fail (results 38011 ms, strip 29074 ms); on branch with resultsRoutes.test.js: 12/12 pass.
- decided tests: none edited; 3000 ms bar unchanged (diff touches only stripAiDisclaimer.js and the new test file).
- Show all 600: still served, test asserts all 600 use cases returned; fetch path untouched, single implementation (closing grep: UNKNOWN_SENTENCE/ASSUMPTION_TAG only in backend/stripAiDisclaimer.js).
- hygiene: noCompanyNames 9/9 pass; notebook cmp equal; bundle-agent-notebook leaves no diff; no emails (example.com only), local paths or customer names in the diff.
- scratch merge onto origin/dev 09b029362 (21 commits ahead of the fix base): clean, 2 files, +79 -1; aborted, dev not pushed.
ITEMS
1. app/backend/stripAiDisclaimer.js:21,31 - root cause masked, not fixed. The UNKNOWN_MARKER gate skips strings without the marker, but a string that has the marker and then a long tail with no sentence mark is still quadratic: 'Col is UNKNOWN_FROM_METADATA. ' + 8 KB of SQL = 36 ms, + 20 KB = 226 ms per string (600 such fields = 20+ s again). Fix: anchor the regex at sentence starts so failed attempts are linear: const UNKNOWN_SENTENCE = /(?<=^|[.!?\n]\s*)[^.!?\n]*\bUNKNOWN[_ ]FROM[_ ]METADATA\b[^.!?\n]*[.!?]?\s*/g; checked equal output to the old regex on 8/8 cases (incl. the resultsRoutes and new-test inputs, back-to-back marker sentences, newlines, leading spaces) and 0 ms on the 20 KB tail, 1 ms on 200 KB. The marker gate may stay as a fast path.
2. app/backend/test/c806ReviewLoadTime.test.js:68-73 - the strip test only covers a long string WITHOUT the marker, which is exactly what the gate hides; add a case 'Col is UNKNOWN_FROM_METADATA. ' + pad(200000, 'select 1 ') asserting < 500 ms and the marker sentence removed. It fails on the current branch (seconds, quadratic) and passes after item 1.
NOTE (not a diff item): fix806q_result.md reports the live 3000 ms bar is still NOT met (5.5 to 7.3 s, six loads); REQ-806 stays open after this fix (its NEXT items: parallel results/usecases reads, gzip of large JSON responses).
D-33: created no App, job, alert, dashboard or Genie space.
DONE 7e31aaefa
