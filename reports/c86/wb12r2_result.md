# wb12r2 result (continues wb12r1)
origin/dev d3e8b1a94. Build: dry-run v1.6.2-rc.8 of origin/dev, scratch App inspire-c98-wb12 on my-aws. Installer run 1002427745963254 (my-aws) was RUNNING at wb12r1 start.
REQ-1267 pending-walk: ledger row is a coordinator status line (fix800d BLOCKED relay), no product acceptance check of its own; tracked under REQ-800.
REQ-1269 pending-walk: ledger row is a relay line marked duplicate of REQ-1404 and REQ-1217.
REQ-1296 pending-walk: ledger row is a walk620d progress note, superseded by REQ-620.
REQ-133 pending-walk: text over the limit is shortened before publish; trigger is a model-generated question over 240 chars.
REQ-1338 pending-walk: relay row superseded by REQ-1182 and REQ-1365.
REQ-1364 pending-walk: accept double-start returns 409 while a run is active (C90-ACCEPT-DOUBLE).
REQ-1364 PASS build v1.6.2-rc.8-dry of origin/dev d3e8b1a94, App inspire-c98-wb12 (my-aws, asset index-6Gvroceo.js); installer run 1002427745963254; walkstartsync6 --row match run 1070986924468953 (202 then session 1797669753825918965, repeat 409 'already running', same run id 1064174856901368); --row accept --session that id run 224493715670753 at 1440x900: first accept 202, repeat accept 409 'already running this match: nothing was started again' with the same run_id 732849590281364 (no second run), 0 page errors. The walker marks the row red only for the designed console 409 (script header says use --once for a clean row); the 1280x800 viewport's first send meets the active run's guard, also 409, same run id. Screenshots are in the deleted results folder; not retained.
REQ-1267, REQ-1269, REQ-1296, REQ-1338 BLOCKED-NOT-A-PRODUCT-CHECK: ledger rows are relay/status lines (see rows above); no live acceptance of their own, proof belongs to REQ-800, REQ-1404/1217, REQ-620, REQ-1182/1365.
REQ-133 BLOCKED not walked: needs a model-generated question over 240 chars; no deterministic live trigger in the time budget. Not worked.
D-33: deleted App inspire-c98-wb12 (my-aws) and workspace folders c98wb12r2walk, c98wb12, /Workspace/Shared/inspire-c98-wb12, /Workspace/Shared/inspire-ai/apps/inspire-c98-wb12. Walk runs are one-off submits, no jobs left. Installer schema in the scratch catalog not dropped (not listed by me).
BLOCKED REQ-133 needs a model-generated question over 240 chars, no deterministic live trigger; REQ-1267/1269/1296/1338 are relay rows with no check of their own
