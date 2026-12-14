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
R-aws-review BLOCKED run 583589423812231 (--wait on session 1797257639595213338) still waiting for the Discover job at 14:36Z; 0 review rows yet. Results land in walkT3_aws_review_20261214T141808Z.
R-adp-review BLOCKED run 713811242562538 (--wait on session 1797255045415451489) same; first review attempt 483337540551597 (no --wait) failed at the Review list, no use cases yet. Results land in walkT3_adp_review2_20261214T141814Z.
R-review-1280x800 BLOCKED not started, needs a finished Discover run (re-run with --phase review --vp laptop).
Left running (mine, scratch): the two --wait review runs above; they end by themselves (95 min cap). Apps untouched.
Not worked on: my-uae, product code, vibe feature, uninstall, Docs, Build MVP and the 6-cell matrix.
Next for the coordinator: when the two review runs end, read their results.json; then run review at --vp laptop.
R-aws-review WAITING 583589423812231 (session 1797257639595213338, no review rows yet at 14:43Z)
R-adp-review WAITING 713811242562538 (session 1797255045415451489, no review rows yet at 14:43Z)
Dev moved to 5f380d04e (valnodata, grantfix); the Apps still serve the older builds above, so the review rows are on those builds.
WAITING 583589423812231
