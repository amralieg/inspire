REQ-483 PASS-PENDING b27a6ed39 origin/dev already satisfies the row: the grantee fix (admins dropped, users = account users) landed as b125117fa (same content as q483f5 7c65a7f07 and 1de768437), on top of 09f5438c6/fc6a47de1 (Build never disabled by app read access) and 7859d5c7d (owned-table grants). Fail-first test: backend/test/appReadsUser.test.js "REQ-483: the workspace groups admins and users ..." (added with the fix). No code change.
Local: appReadsUser.test.js 13 pass, 0 fail on dev b27a6ed39.
Earlier live walk (q483nsr7, my-uae, same code): B01-B05 PASS at 1440x900 and 1280x800, B06 FAIL only on walker expecting Dashboard/Alert the default MVP never builds. Row needs a screen: not walked again now (REQ-AUD-16).
D-33: nothing created (no App, job, schema, Genie space).
Serverless run 37992196993809 (my-adp, backend suite, submitted before the D-C105-11 hold) is not used as proof; node suites are proven on GitHub CI (D-C105-11).
GitHub CI run 50441235727 (workflow_dispatch, ci.yml) on scratch/c98_q483g7, queued 2026-12-19T04:05Z.
q483g7r1: GitHub CI run 50441235727 still queued at resume (2026-12-19). Early job "notebook, size, embed and leak checks" failed at step "leak scan against origin/main" (log not available until the run completes); installer suite and app_shell web 3/4 passed. Not yet attributable to REQ-483 (no code change on this branch). My-gcp UNKNOWN run state is not re-submitted: node suites are on hold (D-G13-14), proof is the GitHub run.
q483g7r2: GitHub CI run 50441235727 (head 2339e8d, this branch adds only report files vs dev) shows failures only in files this branch does not touch: backend node suite = backend/test/exactJsonSites.test.js:88 (lib/agentPublish.js:30 JSON.parse); python unit 9/10 = v230_app_publish_honesty_test.py::test_other_widgets_still_refuse_an_empty_default_and_an_unknown_range_form; frontend browser 2/4 and 3/4 = d00ChooseNone, T-587-UI-*, RC0-1-02 ui tests; leak scan = hits in commit-message text and report lines. All pre-existing on dev b27a6ed39, not REQ-483. The backend job log never reached appReadsUser.test.js (0 mentions), so CI does not prove it either way.
Local proof (node v24, npm ci in app/ and app/frontend): backend/test/appReadsUser.test.js 13 pass, 0 fail (includes the REQ-483 admins/users grantee test).
Pre-existing failures are Medium or below and are not worked here; to be filed by the coordinator as issues.
D-33: nothing created (no App, job, schema, Genie space).
Not walked (row needs a screen; REQ-AUD-16 final-build walk).
DONE 5ec38437f
