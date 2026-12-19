# v250 result (REQ-250)
Branch scratch/c98_v250 from origin/dev 56d14ea0e. Source change: none (src 0/0, tests 0/0).
Note: the gap named in the brief (Copy button clipboard text, scrollable statement box in the Permission Required dialog) belongs to REQ-300, not REQ-250 (REQ-250 is the segmentation companion-tables row, already PASS in g250_result.md). The existing walk app/scripts/live_walk/walk300_408.mjs already reads the clipboard text and the box overflow, so it covers that gap once an App exists.
Build: dry-run release v1.6.2-rc.9 of 56d14ea0e built and leak-scanned clean (0 hits) on this Arclet.
Install: my-gcp installer runs 1089778902626961 and 665967232641283 both FAILED at create-app: "RuntimeError: Create failed: Failed to create app inspire-c98-v250. Workspace 8259555029405006 has reached the maximum limit of 100 apps." my-aws also lists 100 Apps; my-uae and my-adp are not allowed. Freeing a slot means deleting another session's App (destructive, not mine): skipped, listed for Amr.
REQ-250 BLOCKED 56d14ea0e v1.6.2-rc.9 runs 1089778902626961,665967232641283 no App could be created, nothing clicked
D-33: created and deleted: my workspace folder /Users/amr.ali@databricks.com/c98v250 on my-gcp (installer upload). No App, job, alert, dashboard or Genie space was created.
BLOCKED my-gcp and my-aws are both at the 100-App limit (exact error above); needs one finished inspire-c98-* scratch App deleted by its owner, then rerun walk300_408.mjs on a fresh install
