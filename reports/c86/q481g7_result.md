Prior attempts read: newest origin/scratch/c98_q481f5r1 (DONE a29f47413): Monitor "Discovery effort saved" box was the only dollar box without the value disclaimer; Start, Build, Choose, Runs, Implement, Review already carry it on dev. That fix was never merged to dev, so this branch merges it (walk481.mjs conflict resolved to the newer f5r1 version).
Fail-first test app/frontend/test/req481MonitorDisclaimer.test.mjs: dev MonitorPage pass 0 fail 1; this branch pass 1 fail 0. noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff. Closing grep (from f5r1): ConsultantSavedBox was the only dollar box without a disclaimer.
Live proof: f5r1 walk run 289329815569045 (my-gcp, v1.6.2-rc.9 807fae992) PASSED start, build, monitor, review at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx; shots in reports/c86/q481f5_shots/. Not re-walked here: per REQ-AUD-16 the walk is the last step on the final build. NOT-WALKABLE now; the passing test on this branch is the proof.
D-34 (inherited): Review keeps the decided REQ-609 "An estimate, not a promise. Why?" line.
D-33: I created no App, job, alert, dashboard or Genie space.
REQ-481 FIXED scratch/c98_q481g7 e663f21fd Monitor disclaimer merged from f5r1, fail-first test 0/1 before, 1/0 after
DONE dcd103bf3
