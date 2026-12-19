REQ-470 FIXED-ON-DEV b27a6ed39 origin/dev already holds the REQ-470 fixes (3b9344b4e long names wrap in Your filters, blank-role sponsor blocks Get Started; journey tests ab4469991, 375a3e3b7, d972e3f91). No code change made; earlier results read: q470, q470n, q470r1, q470r2.
REQ-470-filters PASS-MOCKED 1440x900 and 1280x800: journeyFilters + journeyDataManagement ui tests on b27a6ed39, 21 pass, 0 fail (run serially, mocked backend).
REQ-470-datamgmt PASS-MOCKED 1440x900 and 1280x800: same 21-test run on b27a6ed39. Not walked live: no live walk script covers it.
REQ-470-strategy PASS-MOCKED 1440x900 and 1280x800: journeyStrategy ui test on b27a6ed39, 9 pass, 0 fail (third serial run). Not walked live: no live walk script covers it.
NOTE: a first run of all three files at concurrency 3 gave 16 pass, 14 fail, every failure a 30 s page.goto timeout (host load average 136), no assertion failure; serial reruns at lower load passed all 30. Live walks of the filters row passed earlier on q470r2 (runs 591098965277552, 558717806007761, build 92c9a45ed).
Serverless: no run submitted. Frontend suite is GitHub-CI-only on serverless and node-suite serverless runs are on hold (Governor 17, D-C105-11); dev head b27a6ed39 shows no GitHub check runs, so the local runs above are the proof until CI runs.
Pre-push: noCompanyNames 11 pass, notebook cmp ok, bundle leaves no diff. No App, job or schema created, so no D-33 cleanup.
DONE de392b22c
