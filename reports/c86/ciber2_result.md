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
NOTE ciber2: run 50517940955 (65cc6d0be) backend node suite: 4804 pass, 3 fail, the same 3 as OPEN above (inspireSetup REQ-1476 expected list; repoRoot x2). Merged origin/dev (f8b593a78) into the branch; the same 3 reproduce locally, nothing else fails
OPEN inspireSetup REQ-1476: the expected-call list sits in the test's own probe (inspireSetup.test.js GRANTS_PROBE); the installer's 3 extra inspire_output calls are the shipped REQ-1476 behaviour, so only the expected list can change, which the hard stops bar; needs a coordinator decision to add the 3 calls (mkdirs, get-status, PATCH CAN_MANAGE) to that list
OPEN repoRoot x2: origin/dev tracks 13 files under reports/ (other builders' results) and this branch adds ciber result files as the brief requires; fix is git rm -r reports/ on dev (deletion of others' files, skipped as destructive) and never merging reports/ to dev
