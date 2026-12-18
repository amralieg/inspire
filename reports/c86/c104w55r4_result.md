# c104w55r4 result (continues c104w55r3) (REQ-615, REQ-623, REQ-626, REQ-630)
Branch scratch/c98_c104w55 from origin/dev 01c6a9641.

## On origin/dev already (no code change)
REQ-615 ON-DEV 945e4fc52, 218f9983e, 63be14060: Python walkers and serverless walks via app/scripts/live_walk/submit_walk.py + walk_job.py. Proof: this row's walks run as serverless jobs.
REQ-623 ON-DEV b7db56ee4, 38bd8d793, 9b9c6220b: workbook, PDF, PPTX, infographic link every use-case ID to the App (brand.js link, ResultsPage side pane).
REQ-626 ON-DEV e6825a504, 9bcf6f716: icons on wizard titles, pills, plan cards, domain tiles, use case rows (c44Icons.test.mjs).
REQ-630 ON-DEV 56c35f369, 527e475d4, e646aa8cb: StatBox, Runs overall band, three aligned boxes, Recent/Value sort (gr1StatBox.test.mjs).

## Install
Dry-run release v1.6.2-rc.9-dry from 01c6a9641 (leak scan 0 hits, nothing published), scratch App inspire-c98-c104w55 on my-gcp.
Settings ~/rcset_c104w55.json; work ~/c98w/c104w55/it/work; walk script app/scripts/live_walk/walkc104w55.mjs (rows 630, 626).

## D-33 cleanup list
App inspire-c98-c104w55; workspace folder c98c104w55; installer job and runs; walk jobs.

Installer run 789523166916951 submitted 21:46Z on my-gcp for App inspire-c98-c104w55 (tag v1.6.2-rc.9-dry from 01c6a9641).


c104w55r1: run 789523166916951 (my-gcp) failed on infrastructure: App compute still STARTING after 5 min (RuntimeError in step_create_app_and_find_sp). App compute was ACTIVE afterwards, so resubmitted on my-gcp (the profile that holds the App and the data catalog) with a rebuilt dry-run release v1.6.2-rc.9-dry from 9394f51c9 (leak scan 0 hits). Settings ~/rcset_c104w55r1.json.


c104w55r2: installer run 1064996650992899 (my-gcp) SUCCESS. App https://inspire-c98-c104w55-8259555029405006.gcp.databricksapps.com RUNNING, build v1.6.2-rc.9-dry from 9394f51c9, served asset index-BWby2VSo.js.
SETUP-SKIP PASS wizard skipped (envSkipsSetupWizard=true, no Setup Wizard text), 1440x900 and 1280x800, 0 console/0 4xx-5xx, serverless run 989650302329049 my-gcp.
Note: the walker c104w55r1 left routed Runs to /#/runs and the wizard check without opening it; the Runs band, boxes and sort live on the Welcome page (/#/start, ChoosePage) so the walker was fixed (walkc104w55.mjs, commit on this branch). First attempts FAILED on the wrong route, not the product.
REQ-630 PASS overall band with score/value/saved iconed boxes on one row, Recent/Value sort engaged, three aligned boxes on a run row; 1440x900 and 1280x800, 0 console, 0 4xx/5xx; run 448460780010663 my-gcp; shots REQ-630_desktop.png REQ-630_laptop.png in workspace folder c98c104w55walks/c104w55r2u630_20261218T222015Z.
REQ-626 PASS wizard title, step pills and path choices carry icons after Start New Discovery; both viewports, 0 console, 0 4xx/5xx; run 149821853169744 my-gcp; shots REQ-626_desktop.png REQ-626_laptop.png in c104w55r2u626_20261218T222015Z.
REQ-615 PASS Python walkers and serverless jobs (submit_walk.py): the setup-skip, 630 and 626 walks above ran as serverless jobs on my-gcp.

c104w55r3: installer run 1064996650992899 already SUCCESS and rows 630, 626, 615 PASS above (not redone). Added walker app/scripts/live_walk/walkc104w55x.mjs (REQ-623: opens first run, takes or generates the Excel workbook, downloads it, counts use-case hyperlinks to the App). Walk submitted: run 558887771228637 my-gcp, results folder c104w55r3u623_20261218T222620Z under c98c104w55walks.
D-33 still to delete: App inspire-c98-c104w55, workspace folders c98c104w55 and c98c104w55walks, installer job and runs, walk jobs.

c104w55r4: run 558887771228637 (my-gcp) FAILED on the walker, not the product: both viewports "no run row on the App" although the App lists 10 runs (screenshot REQ-623_desktop.png). Root cause: walkc104w55x.mjs looked for button:has([data-run-boxes]), but RunBoxes render in the sibling div[data-run-aside], outside the row button (ChoosePage.jsx). Fixed the selector to [data-run]:has([data-run-boxes]) button and waited for the boxes. Resubmitted on my-gcp (the App's profile): run 108057232783757, results folder c104w55r4u623_20261218T223401Z under c98c104w55walks.
D-33 still to delete: App inspire-c98-c104w55, workspace folders c98c104w55 and c98c104w55walks, installer job and runs, walk jobs.
WAITING 108057232783757 my-gcp when the walk ends: read results.json (REQ-623 PASS needs hyperlinks to the App in the downloaded workbook, 0 console, 0 4xx/5xx, both viewports), write the REQ-623 row, D-33 cleanup, DONE
