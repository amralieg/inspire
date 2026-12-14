CANCEL run 483702549962272 (my-aws) cancelled after 155 min: its first attempt failed at 90 min because the walk's OAuth token (about 1 h) expired and the page redirected to the workspace login; a retry then hung. Cause is the in-browser --wait; relaunched without --wait.
RELAUNCH review phase, read-only, no --wait, two parallel serverless runs on my-aws: desktop 1440x900 run 475454166195558, laptop 1280x800 run 369851099089359; both TERMINATED SUCCESS, under the 30 min cap. Build v1.6.2-rc.9 (dev b477d4c4d), App inspire-fw10-aws, Discover session 1797246268521677652, user inspire_test_nonadmin.
R01 PASS use case list from the Discover run visible at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots reports/c73/walk501b_shots/REQ-501_R01_list_*.png
R02 PASS opened use case "Detect Duplicate Customer Records" detail at both viewports, 0 console errors, 0 4xx/5xx, shots REQ-501_R02_detail_*.png
R03 PASS value dialog opened read-only (no Recalculate or Accept) at both viewports, 0 console errors, 0 4xx/5xx, shots REQ-501_R03_value_*.png
Not proven: the Discover job end state on the Monitor (the job line was never parsed, "job=?"); use cases exist, so Discover produced results. Served asset hash not re-checked here (proven in c72 step 1).
Left behind: App inspire-fw10-aws, workspace folder walk501, schema amr_ali_cat_02.walk501. Not worked on: any other App, product code.
DONE c92cbe80e
