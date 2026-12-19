# wb32 walk proofs (REQ-415 REQ-423 REQ-432 REQ-433 REQ-435 REQ-437)
Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb32 on my-aws, catalog schema c98_wb32_inst.
Notes: rows 415/423 have no screen (builders: test-level proof); 433 removed by REQ-523; 437 superseded by REQ-544. 432/435 need a run with use cases in the new App (fresh App has none): the next session must seed or reuse one before walking.
Setup learned: installer needs a venv with databricks-sdk (~/c98w/wb32/venv); assets must be the extracted tar (~/c98w/wb32/it/assets); settings ~/rcset_wb32.json.
WAITING 587414938817414 my-aws poll installer run to SUCCESS, get App URL, then submit walk432/walk435/walk433/walk423 via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks)
