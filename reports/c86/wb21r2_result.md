# wb21r1 (continues wb21) live-walk proof (REQ-346 REQ-348 REQ-353 REQ-357 REQ-374 REQ-409)
Build: dry-run of origin/dev d3e8b1a94 as v1.6.2-rc.9-dry; scratch App inspire-c98-wb21 on my-gcp, catalog c98_wk8_inst (own schema only).
Installer run 747174701988495 submitted 08:31:59Z. Settings ~/rcset_wb21.json; work ~/c98w/wb21/it; venv it/venv (databricks-sdk).
Created for D-33 cleanup: App inspire-c98-wb21, installer job/run, schema(s) in c98_wk8_inst, workspace folder /Users/<me>/c98wb21.
No row walked yet.
wb21 run 747174701988495 (my-gcp) FAILED, root cause: infrastructure quota, step_create_app_and_find_sp (inspire_setup.py:1473): "Failed to create app inspire-c98-wb21. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Resubmitted once on my-aws.
Rebuilt: dry-run v1.6.2-rc.9-dry of origin/dev d3e8b1a94 (leak scan 0 hits); scratch App inspire-c98-wb21r1 on my-aws, catalog amr_ali_cat, settings ~/rcset_wb21r1.json (outside git), work ~/c98w/wb21r1/work.
Created for D-33 cleanup: App inspire-c98-wb21r1 (my-aws), installer job/run 327372047613060, schema(s) in amr_ali_cat, workspace folder /Users/<me>/c98wb21r1. Nothing was created on my-gcp (app create failed); old wb21 folder c98wb21 may exist there.
No row walked yet.
wb21r2: run 327372047613060 (my-aws) FAILED, root cause infrastructure: step_create_app_and_find_sp (inspire_setup.py:1473) 'Workspace 7474654331476930 has reached the maximum limit of 100 apps' (my-gcp also at 100). Resubmitted once on my-uae (80 apps).
Rebuilt dry-run v1.6.2-rc.9-dry of d3e8b1a94 (leak scan 0 hits); scratch App inspire-c98-wb21r2 on my-uae, catalog inspire_walk_uae2, settings ~/rcset_wb21r2.json (outside git), work ~/c98w/wb21r2/it/work, python ~/c98w/q558f1/it/venv/bin/python.
D-33 cleanup list: App inspire-c98-wb21r2 (my-uae), installer job/run 488259573061412, schema(s) in inspire_walk_uae2, workspace folder /Users/<me>/c98wb21r2; from wb21r1 nothing was created (app create failed).
No row walked yet.
WAITING 488259573061412 my-uae when installer run ends SUCCESS, confirm App inspire-c98-wb21r2 served asset hash, then submit_walk.py (--base /Workspace/...) walks per row (REQ-346 REQ-348 REQ-353 REQ-357 REQ-374 REQ-409) at 1440x900 and 1280x800
