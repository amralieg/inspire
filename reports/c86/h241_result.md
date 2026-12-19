# h241 REQ-241 (Build page live version under keep-previous)
Step 1: origin/dev 32288d39c already contains the fix (e80ada8d6 is an ancestor of origin/dev; P64 one live-App rule: kept v<N-1> serves the live name, newest build is the side version; D-LIVE, D-LIVE2). Test app/backend/test/implementLiveVersion.test.js: 12 of 12 PASS on this checkout (node --test, 0 fail). No code change needed, so no new fail-first test.
Earlier attempts wb17r3, wb17r2, wb17r1, c104w29: live walk BLOCKED (needs a v6 live + v7 side App pair, two full builds, hours; none exists on a fresh install).
REQ-241 NOT-WALKABLE scratch/c98_h241 32288d39c live proof needs a keep-previous v6+v7 App pair that cannot be built inside the brief's limits; passing implementLiveVersion.test.js (12/12) on dev is the proof. No Apps, jobs or dashboards created (D-33: nothing to delete).
DONE 32288d39c
