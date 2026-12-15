# fixmvpalert (C80-NO-ALERT, REQ-634 R05), builder for Coordinator 80
Verdict: not a product defect. No code change, no fail-first test (none can honestly fail on current code: the step error already exists).

C80-NO-ALERT PASS-AS-DIAGNOSED root cause, quoted from the implement state table (__inspire_implement.asset_status.alert, my-gcp, session 1797288252375119573, use case AI002UC002): {"state":"failed","error":"<fixture address> is not a user of this workspace, and an alert emails only workspace users"}. The walk gave the alert one recipient that is not a workspace user, so Databricks refused the alert save (backend error "Failed to get user id for email").
Not silent: __inspire_step has the Alert step as started 00:35:54Z then ended_error 00:36:17Z "go/inspire needs attention while alert: ... change the alert recipients"; the final step is ended_warning "Alert not set up: ..."; the use case status is ready_with_warnings (implement_final_status in app/inspire_lib.py: a requested output not built is a warning, only an unpublished App or dashboard is failed). The job run 799241362339752 is SUCCESS by design because the notebook task finished; the output of the task is empty (notebook_output {}), so the walk read no step data.
Why R05 looked silent: walk634k read only `databricks alerts list` and the job state, never __inspire_step or __inspire_implement.
Re-walk: set the alert recipient to a real workspace user (or none: an alert with no recipient is allowed) and check asset_status.alert.state = ready and alerts-v2 for the new alert.
Not worked on: App 500, dashboard parameters, any change to the ready_with_warnings design (a decision for Amr if he wants an unsendable recipient to fail the run).
Side effect: granted USE SCHEMA and SELECT on the scratch schema inspire_w634b to the signed-in user to read the state table.

R05 FAIL->NOT-A-PRODUCT-DEFECT evidence: run 799241362339752 (my-gcp), state table rows above, branch scratch/c80_fixmvpalert
DONE 29d3e8f97
