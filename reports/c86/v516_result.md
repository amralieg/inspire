# v516 result (REQ-516: Review rows plus the permission-dialog Copy / scrollable statement box gap)
Build: dry-run v1.6.2-rc.6 of origin/dev 56d14ea0e (leak scan 0 hits, release staged OK).
Note: the ledger row REQ-516 covers only Review rows; the named gap (Copy clipboard text, scrollable statement box in the Permission Required dialog) is the REQ-300 behaviour (walk300_408.mjs). Both would be walked.
REQ-516 BLOCKED 56d14ea0e v1.6.2-rc.6 installer run 433598506008945 on my-gcp: nothing walked. Error: "RuntimeError: Create failed: Failed to create app inspire-c98-v516. Workspace 8259555029405006 has reached the maximum limit of 100 apps."
Fallback my-aws: `databricks apps list --profile my-aws` also returns 100 Apps (49 are other builders' inspire-c98-* scratch Apps), so a create would fail the same way. my-uae and my-adp are barred by the brief.
Not done: the walks (REQ-516 Review rows, REQ-300 Copy text and scroll box), the shots, any fix. Not tried: deleting other sessions' Apps (not mine; destructive).
To unblock (coordinator, owner of those Apps): free at least one App slot on my-gcp or my-aws (delete a finished scratch App), then re-run drive_install.py for v1.6.2-rc.6 (staged at it/work in the builder's folder; rebuild takes ~3 min) with settings ~/rcset_v516.json.
D-33 cleanup: created no App, job (the installer run was a one-time run), schema or dashboard. Deleted my workspace folder /Users/amr.ali@databricks.com/c98v516 on my-gcp (uploaded release parts).
BLOCKED Workspace 100-App limit on my-gcp and my-aws: "Failed to create app inspire-c98-v516. Workspace 8259555029405006 has reached the maximum limit of 100 apps."
