REQ-483 PASS-PENDING b27a6ed39 origin/dev already satisfies the row: the grantee fix (admins dropped, users = account users) landed as b125117fa (same content as q483f5 7c65a7f07 and 1de768437), on top of 09f5438c6/fc6a47de1 (Build never disabled by app read access) and 7859d5c7d (owned-table grants). Fail-first test: backend/test/appReadsUser.test.js "REQ-483: the workspace groups admins and users ..." (added with the fix). No code change.
Local: appReadsUser.test.js 13 pass, 0 fail on dev b27a6ed39.
Earlier live walk (q483nsr7, my-uae, same code): B01-B05 PASS at 1440x900 and 1280x800, B06 FAIL only on walker expecting Dashboard/Alert the default MVP never builds. Row needs a screen: not walked again now (REQ-AUD-16).
D-33: nothing created (no App, job, schema, Genie space).
Serverless run 37992196993809 (my-adp, backend suite, submitted before the D-C105-11 hold) is not used as proof; node suites are proven on GitHub CI (D-C105-11).
GitHub CI run 50441235727 (workflow_dispatch, ci.yml) on scratch/c98_q483g7, queued 2026-12-19T04:05Z.
WAITING 50441235727 github when the ci run is complete, read its result: if green and appReadsUser.test.js passes write DONE with this run id, else record FAIL with the error line
