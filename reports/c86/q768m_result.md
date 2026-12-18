# q768m: make scratch/c98_fix768csr6 (REQ-768) mergeable

Root cause: the branch's valueCasePlan.js zeroed every revenue or spend total whose why named no row count or numeric column, including a bare "a guess". The decided tests (B-15, FX-51, T1, T2, T8, T8b, the temperature body test) feed exactly that why and expect the model figure kept, marked assumed, for the value range check to tune. Zero made the plan's value 0, so the anchor-range tuning and retry paths never ran. Fix: zero only when the why gives its own figures (a digit) and names no fact, which is REQ-768's invented count times price case. A why with no figures keeps the model figure, marked assumed.
Closing grep: the only site is `const guess` in app/backend/lib/valueCasePlan.js (NO_BASIS is read in assumedWhy and that line).

REQ-768 fix commit PASS before (branch tip fc67d31ff + merge of origin/dev): `node --test c24BVal fx37ModelBody valueSanityBound` = tests 14, pass 8, fail 6 (B-15, 4x FX-51, case plan body test)
REQ-768 fix commit PASS after (7e27c4988): same files = tests 14, pass 14, fail 0
REQ-768 own test PASS valueCasePlanLiveBasis.test.js: 11 pass, 0 fail; the new test (bare guess keeps the figure) fails on the old code (10 pass, 1 fail) and passes on the fix
REQ-768 related files PASS valueCasePlan*.test.js, valueAnchorReview, c44Units: 66 pass, 0 fail; noCompanyNames 11 pass; agent notebook cmp clean; bundle-agent-notebook leaves no diff
Full backend suite, before fix: tests 4779, pass 4763, fail 13. After fix: tests 4779, pass 4765, fail 11.
Remaining 11 failures are not in the listed set and none touch valueCasePlan: Swagger UI pin, installer python tests, packaged zip, start.sh bundle, no-agent-files start, 2 golden-check tests, 2 table/file readability tests, 2 repo-root-tree tests. UNVERIFIED on origin/dev: I did not run them there (the root-tree ones likely trip on the branch's reports/ folder, and the others look like sandbox limits); the coordinator's serverless CI is the proof.
No live walk: backend-only change, no UI. No Apps, jobs or other assets created.

DONE_PLACEHOLDER
