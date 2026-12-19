# g558 result (REQ-558)
Step 1: origin/dev (8233d896f) already satisfies REQ-558; the ledger row text (BUILDING, "not on dev") is stale. Fix on dev: 7c4689556 (agent), 2695d8fec + d7021d59a (routes: measured yearly with no usable date, no refusal, no Retry on 422), fail-first tests a4d6ec313, 28f594652, acc091bfb; walker fix in 02d5657e3 ancestry. All are ancestors of origin/dev. No product code change on this branch (0 src, 0 tests added).
Live proof: not re-run on my-gcp. Existing live walk by builder yreq558r1 (my-uae, build v1.6.2-rc.9, run 270528291723811 SUCCESS): REQ-558_desktop PASS 1440x900 and REQ-558_laptop PASS 1280x800 (Kinds shows the "assumed one year" notice, $120K/year, no refusal, no Retry, 0 console errors, 0 4xx/5xx). Details in reports/c86/yreq558r1_result.md on dev.
Ledger row still reads BUILDING; the coordinator should mark it DONE citing that run.
D-33: I created no App, job, schema or folder; nothing to delete.
REQ-558 FIXED 8233d896f already on dev; prior live walk PASS at both viewports (run 270528291723811)
DONE b64acd88c
