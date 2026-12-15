walk620e (REQ-620 R01-R04), App inspire-w620c, my-gcp, session 1797346039730273531 (20 of 48 use cases selected)
Evidence run 691403145633627 (walk620d rerun, results folder exported and read): "Workload failed" = walk.mjs exit 1 because R03/R04 were red (walk_job.py "SystemExit: walk walk620.mjs red rc=1"); not a crash.
REQ-620_R01 PASS desktop 1440x900 and laptop 1280x800: tick Select all, button "Generate docs for 20" (run 691403145633627, shots REQ-620_R01_*_light.png, 0 console errors, 0 4xx/5xx).
REQ-620_R02 PASS both viewports: click "Generate docs for 20"; Overall scope offers pdf, pptx, xlsx (run 691403145633627, 0 errors).
REQ-620_R03 FAIL (run 691403145633627), cause SCRIPT fault walk620.mjs: expected 80 files (20 x 4) but docOptions.js planFiles makes Excel ONE file per selection, so 20 infographic + 20 PowerPoint + 20 PDF + 1 Excel = 61, the button "Generate 61 files" is correct. Fixed on this branch (want = 3n+1); rerun run 63056525283298.
REQ-620_R04 FAIL (run 691403145633627), cause not yet known: POST /api/inspire/docs/save returned 502 x3 (implementRoutes.js:3935, "The file could not be saved (HTTP <upstream status>)", i.e. the workspace import / volume write was refused, not a 403); 0 files ready, 3 failed, both viewports. Walk now records the 502 body and folder; rerun run 63056525283298 decides script/env vs product.
Not worked on: R05 (Each generate), other REQ rows.
Cleanup D-33 pending: App inspire-w620c, folders c84_walk620c, c86_walk620d, c86_walk620e (after rerun).
WAITING 63056525283298 read results.json in /Workspace/Users/amr.ali@databricks.com/c86_walk620e/walk620e_20261215T194751Z, record R03/R04 and the 502 cause, then run D-33 cleanup
