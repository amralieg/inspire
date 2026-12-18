# q1388r4 (REQ-1388), continues q1388r3
REQ-1388 CODE-ON-DEV scratch/c98_q1388 5f408c3c5 aside pointer-events-none is on dev since 6df1be47a (REQ-594m, 2026-12-07); the ABOUT/CHANGE/VALUE-01Start NOEFFECT toggle fixes are on dev: 347735a02 (aria-expanded toggle), 8e3a0081c (close by X/Escape/outside), c5fda48ab (close on click not mousedown). Named fix commit 5584d807a is not in the repo and is not needed. Live re-walk on my-uae still to run.
BUILD v1.6.2-rc.8 dry-run from 710b1eb29 on my-uae built; installer run 974424835340920 submitted for scratch App inspire-c98-q1388 (settings ~/rcset_q1388r2.json, work q1388r1, python ~/c98w/q1364/venv/bin/python)
INSTALL-FAIL run 974424835340920 my-uae INTERNAL_ERROR/FAILED: InspireTrustError, test setting release .../download/q1388r1 is not the installer's release .../v1.6.2-rc.8. Root cause: drive_install.py was given the work folder name q1388r1 as <tag> but the release was built with --tag v1.6.2-rc.8 (tool usage, not a product bug, no code change). Fix: re-run drive_install.py with tag v1.6.2-rc.8 (work folder symlinked), same profile, no resubmit on another profile needed.
INSTALL-OK run 1074691294895789 my-uae SUCCESS: scratch App inspire-c98-q1388 RUNNING (https://inspire-c98-q1388-3642885996758754.14.azure.databricksapps.com), deployment 01f1faee39b11eaaa876aa5222c351aa.
WALK-RETRY runs 819206965252498 and 901233905200248 FAILED (tool usage, not product): submit_walk.py script arg lacked the .mjs extension, error Cannot find module .../walk/pw/walk616_noeffect. Resubmitted with walk616_noeffect.mjs, no code change.
WALKS submitted on my-uae, rows ABOUT-01Start,ABOUT-Theme,ABOUT-Heading,ABOUT-Change,CHANGE-01Start,CHANGE-Theme,CHANGE-Change,VALUE-01Start: desktop 1440x900 run 904218482630507 (results /Workspace/Users/amr.ali@databricks.com/c98q1388/walks/q1388r3_20261218T142852Z), laptop 1280x800 run 327994752234629 (results .../walks/q1388r3_20261218T142909Z). No job of the App's service principal was running at submit.
WAITING 904218482630507,327994752234629 my-uae when both SUCCESS: read walk.log and results json in the two RESULTS folders with a Haiku subagent, write one PASS/FAIL row per id and viewport (0 console errors, no 4xx/5xx, screenshots), then delete App inspire-c98-q1388, its installer assets under /Workspace/Shared/inspire-ai and the walks folder (D-33), list them, DONE <sha>
WALK-DONE runs 904218482630507 (desktop 1440x900) and 327994752234629 (laptop 1280x800) TERMINATED:SUCCESS on my-uae, App https://inspire-c98-q1388-3642885996758754.14.azure.databricksapps.com (deployment 01f1faee39b11eaaa876aa5222c351aa, release v1.6.2-rc.8 built from 710b1eb29). Console errors 0, page errors 0, bad 4xx/5xx 0, failed requests 0 on every row that ran.
VALUE-01Start-1440x900 PASS clicked "Value across all runs" then "01 Start": EFFECT headings,page-text, aria-current=page, console 0, 4xx/5xx 0, shot desktop_VALUE-01Start.png
VALUE-01Start-1280x800 PASS same clicks, EFFECT, console 0, 4xx/5xx 0, shot laptop_VALUE-01Start.png
CHANGE-01Start-1440x900 PASS clicked "Change" then "01 Start": NOOP-CURRENT-PAGE (aria-current=page marker, not a defect), console 0, 4xx/5xx 0, shot desktop_CHANGE-01Start.png
CHANGE-01Start-1280x800 PASS same, NOOP-CURRENT-PAGE, console 0, 4xx/5xx 0, shot laptop_CHANGE-01Start.png
CHANGE-Theme-1440x900 PASS clicked "Change" then the theme toggle: EFFECT theme-changed (light to dark), console 0, 4xx/5xx 0, shot desktop_CHANGE-Theme.png
CHANGE-Theme-1280x800 PASS same, EFFECT theme-changed, console 0, 4xx/5xx 0, shot laptop_CHANGE-Theme.png
CHANGE-Change-1440x900 PASS clicked "Change" then "Change": EFFECT page-text, console 0, 4xx/5xx 0, shot desktop_CHANGE-Change.png
CHANGE-Change-1280x800 PASS same, EFFECT page-text, console 0, 4xx/5xx 0, shot laptop_CHANGE-Change.png
ABOUT-01Start-1440x900 BLOCKED walker reported NOT-FOUND for the "About this value" button on #/start; no screenshot. Cause: ValueInfo renders only when value totals exist (app/frontend/src/components/ValueTotalsPanel.jsx:76 totals.length>0, and :222), and this fresh scratch App has no completed runs, so the control is absent. Precondition missing, not an observed product defect; the toggle fixes themselves are on dev (347735a02, 8e3a0081c, c5fda48ab). Needs an App with at least one run with value totals; not provided by this brief.
ABOUT-01Start-1280x800 BLOCKED same NOT-FOUND, same cause
ABOUT-Theme-1440x900 BLOCKED same NOT-FOUND, same cause
ABOUT-Theme-1280x800 BLOCKED same NOT-FOUND, same cause
ABOUT-Heading-1440x900 BLOCKED same NOT-FOUND, same cause
ABOUT-Heading-1280x800 BLOCKED same NOT-FOUND, same cause
ABOUT-Change-1440x900 BLOCKED same NOT-FOUND, same cause
ABOUT-Change-1280x800 BLOCKED same NOT-FOUND, same cause
NOT-VERIFIED: served asset hash vs build was not recorded by the walk results (results.json has no hash field); install run 1074691294895789 deployed the build above.
D-33 CLEANUP on my-uae: App inspire-c98-q1388 deleted (state DELETING, delete accepted); /Workspace/Shared/inspire-ai/apps/inspire-c98-q1388 deleted (get-status: does not exist); /Users/<owner>/c98q1388 deleted (q1388r1 work folder, release v1.6.2-rc.8, walks incl. both RESULTS folders; get-status: does not exist). No jobs, alerts, dashboards or Genie spaces were created. NOT deleted: shared installer notebooks and assets/ versions under /Workspace/Shared/inspire-ai and other builders' apps/* folders (not created by this chain). Screenshots kept locally at ~/c98w/q1388r4/it/res/shots (8 files, deleted from the workspace).
DONE df878a0707a0260b9c15958deed4774ff264e60b
