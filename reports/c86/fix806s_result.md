# fix806s (REQ-806, addresses review806 CHANGES on db43b9051), branch fix/c96_fix806s
Item 1 FIXED app/backend/stripAiDisclaimer.js:21 UNKNOWN_SENTENCE anchored with (?<=^|[.!?\n]\s*); same family fixed in app/frontend/src/lib/docgen/docText.js:10 (MARKER_RE) and :23 (SCHEMA_RE). Output equal to the old regexes on 6 cases x 2 patterns; 2 ms on a 200 KB tail. Closing grep for the unanchored prefix "[^.!?\n]*": only the three anchored sites remain (plus a comment).
Item 2 FIXED app/backend/test/c806ReviewLoadTime.test.js (new test: marker sentence + 200 KB tail, a.b tail, 100 KB whitespace run, < 500 ms, marker sentence removed): old code 22664 ms fail, now 4/4 pass. Frontend: app/frontend/test/rc5_stratDoc.test.mjs (new test): old docText 154774 ms fail, now 4/4 pass.
Checks: noCompanyNames 9/9; notebook cmp equal; bundle script no diff; npm run build ok. 3000 ms bar unchanged, no decided test edited.
Lines: src +5 -5, tests +24 -0. D-33: no App, job, alert, dashboard or Genie space created. Live walk not run (server-side regex fix; REQ-806 bar stays open, fix806r covers fetch).
DONE 76e9f14b9
