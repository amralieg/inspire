# haud06: REQ-AUD-06
REQ-AUD-06 NOT-WALKABLE scratch/c98_haud06 85941850f origin/dev already satisfies the row: standing test app/backend/test/req_aud06_three_person_cuj.test.js landed in 2e2943027 (on dev). Run here on origin/dev 85941850f after npm ci in backend and frontend: 1 test, pass 1, fail 0 ("A builds, B runs then builds, C runs: each step is 200 and no grant carries another person's token"). A live walk needs three separate sign-ins (A, B, C) and only one identity exists, so the passing test is the proof. No code change, no new test. Node suite proof on GitHub CI for this branch is the coordinator's run (serverless node hold, D-G13-14).
Created assets to delete (D-33): none (no App, job, alert, dashboard or Genie space created).
Earlier briefs wb28r2/r3/r4 covered REQ-076/079, not AUD-06; c104w105r2 recorded BLOCKED for the same one-identity reason.
DONE 85941850f
