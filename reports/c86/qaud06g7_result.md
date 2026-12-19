# qaud06g7: REQ-AUD-06 (A installs and runs; A installs, B runs; B builds, C runs)

REQ-AUD-06 PASS-PENDING scratch/c98_qaud06g7 b27a6ed39 origin/dev already delivers the row: 2e2943027 added app/backend/test/req_aud06_three_person_cuj.test.js (A builds, B runs then builds, C runs, per-person tokens only, no cross-person GRANT). Earlier builder branch scratch/c98_qaud06 (0fe260dd3) ran it locally: pass 1, fail 0, NOT-WALKABLE (three sign-ins needed, one identity). No code change here. Serverless proof: backend suite, that one file, my-aws run 253208003353472 at b27a6ed39.
No App, job or asset created (D-33: nothing to delete).
WAITING 253208003353472 my-aws read run output; if the test passes write DONE b27a6ed39 with the run id, else record FAIL
