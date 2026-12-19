FIXED exactJsonSites (backend reads agent JSON only through parseExactJson) agentPublish.notebookInfo used a bare JSON.parse (REQ-1437 sidecar read); now parseExactJson, no test change
FIXED inspireSetup deploy/compute-wait + REQ-593 tests installer wait constants were one tuple assignment the test loader cannot extract (NameError COMPUTE_WAIT_MINUTES); split into single assignments
FIXED inspireOwnIdentity stale fixture after REQ-1478 (business name now required): fixture gets '00_business_name', no assertion changed
OPEN inspireSetup "installer gives the app service principal volumes, CREATE MODEL and MANAGE..." expected call list predates REQ-1476 (mkdirs + GET + PATCH on the person's inspire_output); needs the 3 calls added to the expected list, an expected-value change barred by the hard stops
NOTE c24BVal fx37ModelBody personReads req803Scale reqAud01dValueGoldens valueAnchorReview valueSanityBound listed red in run ci_50340361322 (on 6170cec) pass locally on febd13410 (file by file)
NOTE local python installer suite: 353 run, only 2 modules not loadable here (pytest absent locally; CI installs it)
FIXED req593ReadableTables, tableRelationships (3 tests) stale fixtures after REQ-1478: business name added, no assertion changed
FIXED pluralText (walk593g3, walk594h) bare (s) hedges in two live-walk messages now name the noun by count
FIXED tabNames (walk427, walk441, walk529 test) comments named the removed Results tab; now Review
FIXED showcaseRoutes probe104 and walk433 called routes the App does not serve (removed by REQ-523); probe trimmed, walk433 now asserts the banner is gone
FIXED launchStalled catalog list: a stalled App grant read now labels the answer partial (server.js /api/catalogs); fetchWithin timer unref'd so a stalled-call file no longer holds the process 300 s+ (new test in answerWithin.test.js, fails before, passes after)
OPEN repoRoot + committed root tree (2 tests): origin/dev tracks reports/ (mtr148 result files merged to dev); fix is git rm of those files on dev and never merging reports/ (a deletion for the coordinator); this branch also carries reports/c86/cibe_result.md as the brief requires
NOTE run 50515777279 (d5652fd4a) was CANCELLED (superseded by the next push), not a product failure; its backend node suite job never completed
WAITING gh-run-50517940955 github-ci read job 'backend node suite' of run 50517940955 (queued since 17:33Z on 65cc6d0be; gh run view 50517940955 --json jobs); if red, root-cause from gh run view --log-failed; OPEN inspireSetup REQ-1476 (expected-list change barred) and 2 root-tree tests (git rm reports/ on dev) need coordinator decisions
