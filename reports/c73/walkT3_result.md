# walkT3 result (REQ-800)
Build: my-aws App inspire-fw2-aws serves index-C2eAZrSE.js (current dev layout, Path is its own wizard step); my-adp App inspire-fw11-adp serves index-BMETRRNC.js (older build). Walk folders under the owner's workspace walks/ folder: walkT3_aws_start2_20261214T140549Z, walkT3_aws_lap_20261214T141811Z (my-aws); walkT3_adp_start_20261214T132359Z, walkT3_adp_lap_20261214T140616Z (my-adp). One screenshot per row in each shots/ folder, named <row>_<viewport>_light.png.
Harness: reports/c73/walkT3_journey.mjs handles both wizard layouts, waits on [data-wiz-step=data], adds --vp laptop (1280x800).
GRANT my-adp done: USE SCHEMA and SELECT on the one walk data schema to the walk SP (Unity Catalog grants API, accepted). W05..W07 403 /api/run/check are gone.
R-aws-J01 PASS 1440x900 run 938971670975813 (0 console errors, 0 4xx/5xx)
R-aws-J02 PASS 1440x900 same run
R-aws-W01 PASS 1440x900 same run
R-aws-W02 FAIL harness only 1440x900 same run: waited for the old heading text "Data: which data should Inspire use?", the build says "go/inspire"; the wizard did reach the Data step (W03 PASS). Fixed in the harness; re-walked at 1280x800 below.
R-aws-W03..W09 PASS 1440x900 same run (Let me choose, 8 tables ticked, Classify, Links, Filters, Domains, Review, Launch; session 1797257639595213338 launched; 0 console errors, 0 4xx/5xx)
R-aws-M01 PASS 1440x900 same run (Monitor, 121 s)
R-aws-J01..W08 PASS 1280x800 run 450139136304832 (no launch, 0 console errors, 0 4xx/5xx; W02 PASS with the fixed harness)
R-adp-J01..W08 PASS 1440x900 run 864190888973018; M01 PASS
R-adp-W09 FAIL product 1440x900 run 864190888973018: 403 GET /api/inspire/value/answers {"permissions":[],"unreadable":[]} "you did not launch it and you cannot read every table it covers" right after the walk launched session 1797255045415451489; the unreadable list is empty, so the message or the launcher check is wrong for the walk SP (ISSUE Medium, unproven)
R-adp-J01..W08 PASS 1280x800 run 250635319437050 (no launch, 0 console errors, 0 4xx/5xx)
Not worked on: my-uae, product code, vibe feature, uninstall, Docs, Build MVP and the 6-cell matrix.
R-aws-R01_list PASS 1440x900 run 680252135081045 (Review list, session 1797257639595213338, Discover finished 14:31Z; 0 console errors, 0 4xx/5xx)
R-aws-R02_detail PASS 1440x900 same run (use case Detect Unapproved Expense Patterns opened)
R-aws-R03_value PASS 1440x900 same run (value dialog opened read-write)
R-aws-R01_list PASS 1280x800 run 861562001278673 (0 console errors, 0 4xx/5xx)
R-aws-R02_detail PASS 1280x800 same run
R-aws-R03_value PASS 1280x800 same run
R-adp-R01..R03 BLOCKED run 326311109494964 (1440x900): Review list showed no selectable use case (waited for checkbox 'Select ...' 20 s, TimeoutError); /api/inspire/session returned no session body for 1797255045415451489 ('Inspire is getting ready'). Earlier --wait run 713811242562538 cancelled. Cause unproven (Discover on my-adp did not produce use cases for the walk SP, or the walk SP cannot read the session: same family as the W09 403). Needs a Discover run read as the App owner. ISSUE Medium.
R-adp-R 1280x800 BLOCKED same cause, not run.
Runs cancelled by me: 583589423812231 (my-aws --wait, stuck after Discover finished), 713811242562538 (my-adp --wait). Nothing left running; my-uae untouched.
Builds walked: my-aws index-C2eAZrSE.js and my-adp index-BMETRRNC.js, both older than dev 5f380d04e (valnodata, grantfix not walked).
Not worked on: dev 5f380d04e rebuild and re-install, my-adp Discover diagnosis, vibe feature, uninstall, Docs, Build MVP, 6-cell matrix.
BLOCKED my-adp review rows R01..R03 at both viewports (no use cases readable for the walk SP); my-aws start and review phases PASS at 1440x900 and 1280x800 except harness-only W02 (fixed) and my-adp W09 403
