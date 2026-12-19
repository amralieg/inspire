# yreqaud03 result (REQ-AUD-03, continues qaud03f1)
REQ-AUD-03 PASS-by-tests branch scratch/c98_yreqaud03 3814bbfd0 (= origin/dev 3814bbfd0, no code change). The row is satisfied on dev: access model 0289c7e85 (SEC-01), picked tables never excluded 641e9a3d6, walker walkaud03.mjs. The qaud03f1 blocker (personReads.test.js vs req826RequestAccessCopy.test.js wording conflict) is already resolved on dev by aec49d941 (D-G17-6, Opus-reviewed): personReads now expects the Request Access refusal body.
Evidence: local run on dev tree of backend/test/personReads.test.js, req826RequestAccessCopy.test.js, c44AuthzMatrix.test.js: fail 0 (duration 12 s).
Live walk: NOT re-run this session. Earlier live PASS on dev builds: REQ-1407 (8/8) and REQ-1442 (1440x900 and 1280x800, 0 console errors). The latest attempt (c104w104r7) was BLOCKED because the fixture schema has no unreadable table; a re-walk needs a build, install and a fixture with an unreadable table (walkaud03.mjs --session <run> --unreadable <table>), which is owed to the final-build walk (REQ-AUD-16).
Lines added/removed: src 0/0, tests 0/0.
D-33: created no Apps, jobs, dashboards or folders.
Note: a bare git fetch hung; I stopped only my own background task.
DONE c2ea0a94a
