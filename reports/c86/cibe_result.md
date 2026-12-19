FIXED exactJsonSites (backend reads agent JSON only through parseExactJson) agentPublish.notebookInfo used a bare JSON.parse (REQ-1437 sidecar read); now parseExactJson, no test change
FIXED inspireSetup deploy/compute-wait + REQ-593 tests installer wait constants were one tuple assignment the test loader cannot extract (NameError COMPUTE_WAIT_MINUTES); split into single assignments
FIXED inspireOwnIdentity stale fixture after REQ-1478 (business name now required): fixture gets '00_business_name', no assertion changed
OPEN inspireSetup "installer gives the app service principal volumes, CREATE MODEL and MANAGE..." expected call list predates REQ-1476 (mkdirs + GET + PATCH on the person's inspire_output); needs the 3 calls added to the expected list, an expected-value change barred by the hard stops
NOTE c24BVal fx37ModelBody personReads req803Scale reqAud01dValueGoldens valueAnchorReview valueSanityBound listed red in run ci_50340361322 (on 6170cec) pass locally on febd13410 (file by file)
NOTE local python installer suite: 353 run, only 2 modules not loadable here (pytest absent locally; CI installs it)
WAITING gh-run-50515777279 github-ci read job 'backend node suite' of that run (gh run view 50515777279 --json jobs); if red, root-cause from gh run view --log-failed; OPEN inspireSetup REQ-1476 expected list needs approval
