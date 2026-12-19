REQ-784 step 1: already on origin/dev. Bulk Calculate value for the ticked use cases landed in b2cd678d7 (merge 163b5b5f6), stamped like the card in 5aee5516a (merge 42a5aab2c), UI tests follow it in 8049c5dd7. Ledger row still says "walk pending".
REQ-784 unit: app/frontend/test/valueBulk.test.mjs 16/16 pass on origin/dev 9510676c2 (node --test, local).
Live walk on my-gcp: release build for scratch App inspire-c98-q784 in progress (dry-run v1.6.2-rc.9 from 9510676c2).
Continuation q784r1: build done (v1.6.2-rc.9 dry-run from 9510676c2, release in ~/c98w/q784/it/work), release uploaded to workspace, installer run 588871509794969 on my-gcp is RUNNING (not failed; earlier UNKNOWN was a failed status read). Settings ~/rcset_q784.json.
WAITING 588871509794969 my-gcp when installer run SUCCESS, confirm App inspire-c98-q784 is up (served hash = build), walk bulk Calculate at 1440x900 and 1280x800, then delete App/schema per D-33
