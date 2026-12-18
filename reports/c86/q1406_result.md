# q1406 (REQ-1406)

REQ-1406 FIXED-ON-DEV 92c9a45ed (branch scratch/c98_q1406 = origin/dev): the W09 FAIL (no first use case within 20 min) was a walk measurement fault, not a slow stage. Fix d2d69d9d2 (REQ-189 / REQ-1423: journey.mjs counts the Monitoring board [data-live-use-case], not Results rows) is an ancestor of dev; walk REQ-1433 on dev 22b3898d0 (contains the fix): W09 PASS at 1440x900 and 1280x800, first use case 162 s vs the 1200 s bar. The other clause, leftover session rows in the _inspire tables (PERMISSION_DENIED MODIFY), is a walk-principal grant gap on the scratch tables (harness, same class as REQ-1403/REQ-1432), not App code; no App change needed.
Live proof on my-uae: build and install of scratch App inspire-c98-q1406 in progress.
