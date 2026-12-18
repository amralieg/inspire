# c104w55r1 result (continues c104w55) (REQ-615, REQ-623, REQ-626, REQ-630)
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

WAITING 1064996650992899 my-gcp when the installer run ends: confirm App inspire-c98-c104w55 RUNNING and wizard skipped, then walk 630 and 626 (walkc104w55.mjs via submit_walk.py), prove 615 by those serverless walks, check 623 export link, D-33 cleanup, DONE
