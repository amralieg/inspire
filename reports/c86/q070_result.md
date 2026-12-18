REQ-070 PARTIAL scratch/c98_q070 52f83744e dev CI red on eeb6091d0 (run 50253630560); NOT-WALKABLE (row is a CI check; proof is the green CI run on the coordinator's serverless full suite)
FIXED repoRoot x2: leaked reports/ folders removed from the dev tree (4/4 pass)
FIXED exactJsonSites: implementRoutes.js alert-recipient read uses parseExactJson (3/3 pass)
FIXED reqAud01dValueGoldens x2: value-case plan goldens regenerated (check mode current; reqAud01dDiscoverRows 5/5)
FIXED python v169/v220 redaction x3: shell_redact.py synced to the notebook REDACT_SOURCE, embed and notebooks regenerated (3 files, 104 pass)
OPEN v198 notebook size: agent notebook 5,905,069 bytes, within 100,000 of the 6,000,000 cap; needs a size cut (not done)
NEEDS DECISION (stale decided tests, I did not edit them; each changes an expected value): inspireSetup (REQ-1468 added a read-only SELECT the grant probe counts), happyPathStops (REQ-037 removed one throw site, count 2 -> 1), implementTableReads (403 body now carries permissions/request), c92MissingTable500 (b) (REQ-1410 makes an unknown session 200 when no session table exists, test expects 403)
NOT REPRODUCED frontend unit 1/6 (job ends without a summary; c43Infog2 alone passes); leak scan hit is a ledger row with the word logfood (ledger is the coordinator's)
Pre-push: noCompanyNames 11/11, notebook copies cmp ok, bundle leaves no diff.
Note: this result file is under reports/; merge the code commits, not this file (repoRoot test).
BLOCKED edit of 4 decided tests refused (Undermining Oversight); v198 notebook size cut and frontend 1/6 left open
