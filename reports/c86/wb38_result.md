# wb38 live-walk proof for REQ-524 REQ-525 REQ-526 REQ-527 REQ-529 REQ-530
Dev sha d3e8b1a94. Dry-run release v1.6.2-rc.9 built from it (leak scan 0 hits).
D-wb38-1: my-gcp install FAILED (installer run 561500754624466): "Failed to create app inspire-c98-wb38. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Deleting other builders' Apps is not mine to do, so the walk moves to my-aws (87 allowed profile, 97 apps). my-gcp scratch fixture schema and workspace folder dropped.
WAITING install on my-aws (drive_install.py, log it/install3.log) then discovery run on amr_ali_cat_02.c98_wb38_src
