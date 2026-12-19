REQ-1394 FIXED-ON-DEV scratch/c98_q1394g7 b27a6ed39 the fix landed on dev: 4394efb29 (REQ-1408, REQ-1394) merged via 4210737c8 and 2c76dbdb6; it is an ancestor of origin/dev b27a6ed39. Earlier branch c98_q1394 (92c9a45ed) found it unmerged at that time; it is now merged. No second fix written.
REQ-1394 NOT-WALKABLE the reason shows only when every page of a built App is set aside; the UI cannot cause that on demand. No App, job or alert created (nothing to delete under D-33).
REQ-1394 PASS scratch/c98_q1394g7 b27a6ed39 serverless py suite on my-aws run 255256725780799 (TERMINATED:SUCCESS), rc2_fix_genie_grouping_test.py and r48_set_aside_test.py: 15 passed in 7.99s, 0 failed. No App, job or alert created (nothing to delete under D-33).
DONE 3957fb5e1
