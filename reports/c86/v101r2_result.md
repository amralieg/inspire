# v101r1 result
Build: dry-run v1.6.2-rc.9 from origin/dev cbd61fded, installer run 474902739824910 on my-gcp (catalog c98_wk8_inst, App inspire-c98-v101).
Inherited from v101 (above). Run 474902739824910 on my-gcp FAILED: infrastructure, 'Workspace has reached the maximum limit of 100 apps' (inspire_setup.py:1473, create app). Resubmitted once on my-aws (catalog amr_ali_cat_02, same dev cbd61fded release).
WAITING 525363299947578 my-aws when the installer run is SUCCESS: run the REQ-101 walk (failing build, plain reason and options, 1440x900 and 1280x800, shots in reports/c86/shots/REQ-101_<viewport>.png), then delete inspire-c98-v101 and its schema in amr_ali_cat_02 (D-33)

# v101r2 (continues v101r1)
Run 525363299947578 on my-aws FAILED: infrastructure, 'Workspace 7474654331476930 has reached the maximum limit of 100 apps' (inspire_setup.py:1473, create app). Third attempt on my-gcp (97 to 99 of 100 apps at the time) with a fresh dry-run build v1.6.2-rc.9 from the same dev cbd61fded, installer run 793478410608163 (catalog c98_wk8_inst, App inspire-c98-v101).
WAITING 793478410608163 my-gcp when the installer run is SUCCESS: run the REQ-101 walk (failing build, plain reason and options, 1440x900 and 1280x800, shots in reports/c86/shots/REQ-101_<viewport>.png), then delete inspire-c98-v101 and its schema in c98_wk8_inst (D-33); if it fails on the 100-app limit again record REQ-101 BLOCKED with that error
