# wb32r1 (continues wb32) walk proofs (REQ-415 REQ-423 REQ-432 REQ-433 REQ-435 REQ-437)
Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb32 on my-aws, catalog schema c98_wb32_inst.
Notes: rows 415/423 have no screen (builders: test-level proof); 433 removed by REQ-523; 437 superseded by REQ-544. 432/435 need a run with use cases in the new App (fresh App has none): the next session must seed or reuse one before walking.
Setup learned: installer needs a venv with databricks-sdk (~/c98w/wb32/venv); assets must be the extracted tar (~/c98w/wb32/it/assets); settings ~/rcset_wb32.json.
wb32r1: installer run 587414938817414 (my-aws) SUCCESS; App inspire-c98-wb32 RUNNING (https://inspire-c98-wb32-7474654331476930.aws.databricksapps.com), active deployment SUCCEEDED.
wb32r1: first walk (walk432.mjs, assets deliberately empty, probe for a use-case session in the fresh App) submitted as run 374742994362005 on my-aws; results folder /Workspace/Users/amr.ali@databricks.com/walks/wb32r1_20261219T084251Z.
Rows so far: REQ-415 and REQ-423 have no screen (test-level proof by builders, on dev); REQ-433 removed by REQ-523; REQ-437 superseded by REQ-544; REQ-432 and REQ-435 need a session with use cases in the App.
Not worked on yet: seeding a session with use cases, walks 435/433/423, D-33 cleanup of App inspire-c98-wb32.
WAITING 374742994362005 my-aws read results.json in the results folder; if it says no session, seed one (journey.mjs --phase start on a fixture schema), then walk432/walk435 with --session
