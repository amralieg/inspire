# g649 REQ-649 (same steps after "let me choose" and "let Inspire find")
Step 1: origin/dev (d28e84d1d) already satisfies the row. Fix and test landed earlier: 600fef800 (merge c98_ft59), 9bceb54d2 (test app/frontend/test/ui/req649SameSteps.ui.test.mjs: Links and Domains steps draw identical DOM on both paths, non-empty), plus 262b686d9/b8c8af574/81602faaf/4f071cfd4 for the table-choice fixes. No code change needed; no fix commit.
Local proof on this branch (= origin/dev d28e84d1d): node --test --test-global-setup=test/ui/prebundle.mjs test/ui/req649SameSteps.ui.test.mjs -> tests 2, pass 2, fail 0 (links 6.5s, domains 3.5s).
GitHub CI for dev: runs for recent dev SHAs are cancelled or pending (e.g. 50487585831 pending on d28e84d1d), so no green run to cite; serverless node suites are on hold (D-G13-14), so none submitted.
Live walk: the row's acceptance check is the DOM-diff test itself, so no scratch App was installed. Nothing created, nothing to delete (D-33).
REQ-649 NOT-WALKABLE d28e84d1d acceptance is the passing DOM-diff test on origin/dev (2/2 pass locally)
DONE d28e84d1d
