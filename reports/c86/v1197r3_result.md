# v1197r3 REQ-1197 (gap: REQ-300 Permission Required dialog, Copy text and scrollable statement box)
v1197r1 run 1075647718963345 (my-gcp) FAILED: "Failed to create app inspire-c98-v1197. Workspace 8259555029405006 has reached the maximum limit of 100 apps" (infrastructure, not product). Resubmitted once on my-aws into the reused App inspire-c98-c104w77c1 (D-C109-1).
Build: dry-run v1.6.2-rc.9 from branch scratch/c98_v1197r2 (code = origin/dev 56d14ea0e), catalog amr_ali_cat, leak scan 0 hits.
Created (D-33): no new App; installer job runs, workspace folder c98v1197r2; the reused App is not deleted (D-C109-1).
v1197r2 run 1090394112505310 (my-aws) FAILED: "Failed to create app inspire-c98-c104w77c1. Workspace 7474654331476930 has reached the maximum limit of 100 apps." (infrastructure: app cap; not product). my-gcp hit the same cap in v1197r1, so resubmitted once on my-uae (99 apps at submit) into new scratch App inspire-c98-v1197r3.
Build: dry-run v1.6.2-rc.9 from branch scratch/c98_v1197r3 (code = origin/dev 56d14ea0e), catalog amrali_wwi, leak scan 0 hits. Installer run 482236246188340 (my-uae).
To delete before DONE (D-33): App inspire-c98-v1197r3 (my-uae), workspace folder c98v1197r3, installer job runs.
WAITING 482236246188340 my-uae when the installer run ends SUCCESS, check App inspire-c98-v1197r3, submit walk300_408.mjs at 1440x900 and 1280x800 and record REQ-1197
