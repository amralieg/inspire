# qaud06g7r1 (continues qaud06g7): REQ-AUD-06 (A installs and runs; A installs, B runs; B builds, C runs)

REQ-AUD-06 NOT-WALKABLE scratch/c98_qaud06g7 b27a6ed39 origin/dev already delivers the row: 2e2943027 added app/backend/test/req_aud06_three_person_cuj.test.js (A builds, B runs then builds, C runs; each step 200; only the acting person's token; no cross-person GRANT). No code change on this branch. Live walk needs three sign-ins, one identity exists.
REQ-AUD-06 PASS local at b27a6ed39: npm ci in app/backend and app/frontend, node --test test/req_aud06_three_person_cuj.test.js: tests 1, pass 1, fail 0.
REQ-AUD-06 FAIL serverless my-aws runs 253208003353472 (my glob matched no file) and 333099510479671 (file selected, node test failed with MODULE_NOT_FOUND in test/support/implementApp.js): serverless installs no npm packages, so backend tests that import express/react cannot run there. Environment limit (REQ-1471), not a product failure. Not retried. The GitHub CI job of this commit is the CI proof.
No App, job or asset created besides the two CI runs (D-33: nothing to delete).
Governor 17 D-C105-11: serverless node suites on hold, so the node proof is GitHub CI of this branch: workflow_dispatch of ci.yml on scratch/c98_qaud06g7, run https://github.com/amralieg/inspire/actions/runs/50440925972 (id 50440925972).
REQ-AUD-06 PENDING github-ci run 50440925972 still in progress at 110s into qaud06g7r1 (all jobs queued/running, installer suite passed); backend node suite not yet finished.
No App, job or asset created by qaud06g7r1 (D-33: nothing to delete).
WAITING 50440925972 github-ci read it with gh run view 50440925972 -R amralieg/inspire (GH_TOKEN of amralieg); if "backend node suite" passes write DONE b27a6ed39 with this run id, else read the failed job log with a Haiku subagent and record FAIL with the error line
