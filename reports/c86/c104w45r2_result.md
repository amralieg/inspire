# c104w45r2 result (REQ-790, REQ-784)

Premise check on my-gcp (profile works; user authenticated):
- `databricks apps get inspire-c98-c104w26s`: "App with name inspire-c98-c104w26s does not exist or is deleted." The apps list (68 apps) has no c104w26s; only inspire-c98-c104w26 (RUNNING, different App, its runs not confirmed).
- `databricks jobs get 115772033247803` and `1092672878936252`: "Job 115772033247803 does not exist." / "Job 1092672878936252 does not exist." No discovery job in the 124 jobs on the profile.
- So no App with a finished run exists. A fresh scratch install would have an App service principal that cannot read c98_wk8_data.fixture.customers without a GRANT (catalog grants list only named principals); the brief bars grants and new catalogs.

REQ-790 BLOCKED named App and finished discovery runs are deleted; no finished run to open the value wizard on; code on dev (ValueEditPanel.jsx), not proven live.
REQ-784 BLOCKED same cause; bulk "Calculate value for N" not exercised live; code on dev (ValueBulkBar.jsx, BulkCalculateDialog.jsx).

Lines added/removed: src 0/0, tests 0/0. No Apps, jobs or other assets created, so nothing to clean up (D-33).
BLOCKED named App inspire-c98-c104w26s and jobs 115772033247803, 1092672878936252 do not exist on my-gcp; a new App cannot read c98_wk8_data without a GRANT the brief bars
