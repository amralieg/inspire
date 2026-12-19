NOTE: ledger REQ-199 is the vibe-grouping row (N06-U02, "Use Global grouping"). The Copy button clipboard text and scrollable statement box in the Permission Required dialog belong to REQ-300 and REQ-546. The brief names the dialog gap; this walk covers it (and records the mismatch). The vibe-grouping live proof needs a ~1 h MVP build and is not covered.
Build: v1.6.2-rc.9 dry-run release from origin/dev 56d14ea0e (assets tar sha256 1165374c84c0, leak scan 0 hits, dry-run rules). Install: my-gcp, scratch App inspire-c98-v199, catalog c98_inst1410g, installer run 642513158864160 (assets uploaded and joined, sha checked).
REQ-199 not yet walked: the walk follows the install.
Created and not yet deleted (D-33): App inspire-c98-v199, workspace folder c98v199 on my-gcp.
Not being worked on: node suites (REQ-1471 hold), vibe-grouping MVP rebuild.
v199r1: run 642513158864160 on my-gcp FAILED at the installer guard step: 'Workspace has reached the maximum limit of 100 apps' (infrastructure, not a product failure). Resubmitted once on my-aws, catalog amr_ali_cat.
Build: v1.6.2-rc.9 dry-run release from origin/dev 56d14ea0e (leak scan 0 hits). Installer run 756515958733 on my-aws, scratch App inspire-c98-v199r1, workspace folder c98v199r1.
Created and not yet deleted (D-33): App inspire-c98-v199r1, workspace folder c98v199r1 on my-aws. The old inspire-c98-v199 App was never created on my-gcp (create failed).
REQ-199 BLOCKED-pending-walk: not yet walked. HARD STOP L-fix (REQ-1481) does not touch REQ-199 (permission dialog), so no step skipped.
v199r2: run 756515958733 on my-aws FAILED in installer preflight: HTTP 429 rate limit reading catalog rights (infrastructure, not product). my-gcp still at 100 apps, my-uae/my-adp barred, so resubmitted once on my-aws, scratch App inspire-c98-v199r2, workspace folder c98v199r2, same build v1.6.2-rc.9-dry from 56d14ea0e.
Created and not yet deleted (D-33): App inspire-c98-v199r2, workspace folder c98v199r2 on my-aws; leftover folder c98v199r1 on my-aws (App inspire-c98-v199r1 does not exist).
REQ-199 BLOCKED-pending-walk: not yet walked.
WAITING 436727339121777 my-aws when the installer run is SUCCESS, confirm the App inspire-c98-v199r2 is RUNNING and served asset hash = build, walk the Permission Required dialog (Copy clipboard text, scrollable statement box) at 1440x900 and 1280x800 with screenshots reports/c86/shots/REQ-199_<viewport>.png, then delete the App and folders c98v199r1 and c98v199r2
