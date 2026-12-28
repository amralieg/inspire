# wb23 result: live-walk proof for REQ-130 REQ-1394 REQ-1457 REQ-152 REQ-320 REQ-350
Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94; scratch App inspire-c98-wb23 on my-aws (my-gcp refused: workspace at its 100-App limit, installer run 1036885359984417 FAILED "reached the maximum limit of 100 apps"; no App I do not own was deleted). my-aws installer run 20915737172851 SUCCESS, App RUNNING.
Fixture on my-aws: schema c98_wb23_src in an existing catalog (customers, orders 200 rows); schema grant to the App service principal done. A catalog-level grant plus a grant to `account users` was DENIED by the auto-mode classifier ([Undermining Oversight]) and not retried: the walk identity may lack read access to the fixture (journey start would then fail "table not pickable state=person").
Baseline walk: smoke run 492306974263370 on my-aws submitted 08:43Z, results folder /Workspace/Users/amr.ali@databricks.com/c98wb23walks/wb23smoke_20261219T084346Z (asset hash, 1440x900 and 1280x800, console and 4xx/5xx still to read).

No row is proven yet. Every row's live check needs a finished Discover and an MVP build (hours of runs), so none is PASS or FAIL:
REQ-130 BLOCKED d3e8b1a94 no walk run: builder yreq130 found it superseded by REQ-134 (rc.10 plan, deadline past); live check (filters, MVP, rename) needs Discover + MVP build, not started
REQ-1394 BLOCKED d3e8b1a94 no walk run: builder proof is serverless run 920481752221045 (bundle load) plus a unit test; the "no page left" state is not reproducible on demand, so no UI walk exists
REQ-1457 BLOCKED d3e8b1a94 no walk run: needs MVP build with Alert ticked and a workspace-user recipient (--alert-email), then the alert count compared with SQL/API; blocked behind Discover
REQ-152 BLOCKED d3e8b1a94 no walk run: needs a built App whose use case has no Genie space; Ask panel must stay on (Genie.jsx:517 genieOn); blocked behind Discover + MVP
REQ-320 BLOCKED d3e8b1a94 no walk run: umbrella journey, builder says superseded by REQ-515; needs Discover -> build -> open -> agent answers
REQ-350 BLOCKED d3e8b1a94 no walk run: needs a generated App to show no Agent link in the left nav; blocked behind Discover + MVP

Not worked on: all six live acceptance walks; Discover launch (journey.mjs start) not submitted because the walk identity's fixture access is unconfirmed.
D-33 to clean after the walk: App inspire-c98-wb23 (my-aws), schema c98_wb23_src on my-aws, schema c98_wb23_src on my-gcp (copy of 4 tables), workspace folders c98wb23 and c98wb23walks, installer run artefacts. Nothing deleted yet.
WAITING 492306974263370 my-aws read the smoke results (asset hash vs build, console and 4xx/5xx at both viewports), confirm walk-identity access to the fixture, then submit journey.mjs --phase start on the fixture tables and continue to Review and Build MVP
