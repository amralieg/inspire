REQ-1113 PASS origin/dev c433ec946 (ancestor of current origin/dev 0c118ff2a). The row (docs walk failed at W05_links, table picker click timeout) was a walk table-picking/Classify defect, fixed on dev by 09052c2f5, 02521850d, 22b3898d0, d6558496c and 641e9a3d6 (earlier branch scratch/c98_q1113r1, DONE 023ea3c58). No new code on this branch.
Live proof already on record from that branch: W05_links PASS on build v1.6.2-rc.9 (dry-run of c433ec946), App inspire-c98-q1113 on my-uae, walk run 63004268833176 at 1440x900 and run 85314165151149 at 1280x800; J01..W09 + M01 PASS at both viewports, 0 console errors, no 4xx/5xx.
No new serverless run submitted: the row is a node/UI suite and the serverless node CI hold (D-G13-14) is in force; GitHub CI on dev is run 50443944877 (pending at 0c118ff2a). Nothing created by this builder (no App, job or folder on any workspace), so nothing to delete under D-33.
Not done: ledger row status is not edited here (the coordinator closes it).
DONE 92005eae3
