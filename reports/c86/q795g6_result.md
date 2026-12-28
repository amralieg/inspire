# q795g6 result
REQ-795 PASS e32c4d162 already satisfied on origin/dev, no code change: Request access answers through the API (5f349ffe, 9e9d0b5b, 605d4772); window.open remains only on the explicit "Open the Permissions page" button shown when the API refuses. Earlier live walk c104w61 (run 448092028187173, my-gcp, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx) and q795f5 (9bd8e0112) agree.
Serverless proof: run 300870042409473 (my-gcp, backend suite, accessRequest.test.js, sha e32c4d1626f17b43967e56161967f394d1533fca): SUCCESS, 20 pass, 0 fail.
Runs that did not prove anything: 1012919595079698 (my-adp, my own --files glob matched no file: "no test files selected"); 744133620960502 (my-adp, "OSError: [Errno 8] Exec format error: 'node'", node unusable on that serverless image; use my-gcp for node suites).
Not re-walked live (brief: test run is the proof when dev already delivers).
Lines: src +0 -0; tests +0 -0.
D-33: created no App, job, alert, dashboard or Genie space.
DONE 84ac1cee1
