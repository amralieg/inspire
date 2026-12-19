# g330 result (REQ-330)
Step 1: origin/dev already contains the fix: e885ca4e7 (raw tab-separated Genie copy dropped from answer text; f12_genie_answer_test fail-first), with cr330 earlier; dev head at start cbd61fded. Row stays open only for the live acceptance walk.
Step 3 live proof: dry-run release v1.6.2-rc.9 built from cbd61fded (work /home/amr.ali/c98w/g330/it/work/g330b, settings ~/rcset_g330.json, catalog amrali_cat), installer job submitted on my-gcp as scratch App inspire-c98-g330: run 431911963826168.
Next after the install SUCCESS: Discover, then MVP build (mvp.mjs), then app/scripts/live_walk/walkask330.mjs --mvp-url <App> at 1440x900 and 1280x800; then delete App, job, schemas (D-33).
Not worked on: any other REQ.
REQ-330 PENDING cbd61fded installer run 431911963826168 my-gcp, live Ask walk not yet run
g330r1: run 431911963826168 on my-gcp FAILED at step_create_app_and_find_sp: 'Failed to create app inspire-c98-g330. Workspace 8259555029405006 has reached the maximum limit of 100 apps.' (infrastructure quota, not a product failure; my-uae is also at 100 apps).
g330r1: resubmitted once on my-aws (96 apps): release v1.6.2-rc.9 dry-run built from a00cdf483 (App code equals cbd61fded), catalog amr_ali_cat, scratch App inspire-c98-g330, installer run 41775204266168.
Not worked on: any other REQ; no product code change (origin/dev already holds the fix e885ca4e7).
REQ-330 PENDING cbd61fded installer run 41775204266168 my-aws, live Ask walk not yet run
g330r2: run 41775204266168 (my-aws) FAILED at step_create_app_and_find_sp: 'Failed to create app inspire-c98-g330. Workspace 7474654331476930 has reached the maximum limit of 100 apps.' (infrastructure quota, not product). App counts now: my-gcp 98, my-aws 98, my-uae 99, so the quota freed.
g330r2: resubmitted the same dry-run release v1.6.2-rc.9 (App code equals cbd61fded) on my-aws, catalog amr_ali_cat, scratch App inspire-c98-g330, settings ~/rcset_g330r2.json: installer run 776924795127753.
Not worked on: any other REQ; no product code change (origin/dev holds fix e885ca4e7).
REQ-330 PENDING cbd61fded installer run 776924795127753 my-aws, live Ask walk not yet run
WAITING 776924795127753 my-aws when the installer run is SUCCESS: submit journey.mjs Discover then mvp.mjs for scratch App inspire-c98-g330 (settings ~/rcset_g330r2.json, tag v1.6.2-rc.9), then walkask330.mjs both viewports; then D-33 delete App, job, schemas
g330r3: installer run 776924795127753 my-aws SUCCESS; scratch App inspire-c98-g330 RUNNING at https://inspire-c98-g330-7474654331476930.aws.databricksapps.com (App SP ef886f37-58db-4278-b87c-f75541d0649c, no SP run active before submit). The g330r2 settings file ~/rcset_g330r2.json is not on this Arclet (inspire-w21); the App needs none for walks.
g330r3: Discover walk (journey.mjs --phase start, tables amr_ali_cat.student_club.member,event,expense) submitted on my-aws: run 945122314949518, results /Workspace/Users/amr.ali@databricks.com/walks/g330r3_20261219T141719Z.
Not worked on: any other REQ; no product code change (origin/dev holds fix e885ca4e7).
REQ-330 PENDING cbd61fded Discover run 945122314949518 my-aws, MVP build and live Ask walk not yet run
WAITING 945122314949518 my-aws when the run is SUCCESS: read the session id from its results (journey start), run journey.mjs --phase review --session ID --wait if needed, then mvp.mjs --session ID --vp desktop for App inspire-c98-g330 (my-aws, base /Workspace/Users/amr.ali@databricks.com/walks, --grant-app-sp ef886f37-58db-4278-b87c-f75541d0649c), then walkask330.mjs --mvp-url <built MVP App URL> (both viewports built in); then D-33 delete App, job, schemas
