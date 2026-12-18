# qupg01: REQ-UPG-01 (Critical feature)
Branch scratch/c98_qupg01 from origin/dev 92c9a45ed. Code already on dev (24 commits name REQ-UPG-01; upgradeV160.test.js 6 tests, valueTotalsMerged.test.js, valueWizardMeasure.ui test 7b); no new code change.
Open on the row: settings-selection rows (Edit > Data page, "How the MVP measures it") and the desktop Edit gap, both unwalked in reports/c74.
Live proof: dev 92c9a45ed built as dry-run v1.6.2-rc.9 (my-gcp), installer run 967045631219388 for scratch App inspire-c98-qupg01 (catalog c98_wkmvp2_inst).

## qupg01r1 (continuation)
Run 967045631219388 (my-gcp) FAILED: infrastructure, installer step_create_app_and_find_sp: App compute still STARTING after 5 min (the App was ACTIVE later). No product failure.
Resubmitted once on my-aws: dev-based dry-run v1.6.2-rc.9 built from 57ab57e3a, scratch App inspire-c98-qupg01, catalog amr_ali_cat, installer run 941997332892465.
To delete before DONE (D-33): App inspire-c98-qupg01 on my-gcp (left by the failed run), App inspire-c98-qupg01 on my-aws, workspace folders c98qupg01r1, any walk jobs.
WAITING 941997332892465 my-aws when the installer run succeeds, seed N01-U01 saved answers, then submit the settings-selection walk (Edit > Data page) at 1440x900 and 1280x800
