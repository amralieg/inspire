q1460g7: origin/dev b27a6ed39 already contains the REQ-1460 fixes (a1ee12e03, 0a539e006, d8ad570fa, e5c099510; e5c099510 is an ancestor of dev). Prior builders q1460..q1460r4 proved 4/4 on my-uae (11 environment-only failures) and 1/4 SUCCESS on my-gcp. No code change needed.
REQ-1460 FIXED origin/dev b27a6ed395526c2791a7179cc053d30f7a29f98e fixes landed; NOT-WALKABLE in the UI (CI helper); proof run submitted: py shard 4/4 on my-aws run 321707283380447 (pass condition: no rc=-6, real pass/fail counts, only serverless-environment failures v220 genie relay and v295 python3.13)
D-33: nothing created.
WAITING 321707283380447 my-aws read the run result (Haiku scout, 1 KB), write REQ-1460 PASS with counts, then DONE b27a6ed39
