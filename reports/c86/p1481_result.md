# p1481 (REQ-1481..1485) live proof, builder state

Base: origin/dev febd13410 (contains the merge train mtr148). Branch scratch/c98_p1481. No code changed.

Step 1 build: dry-run release v1.6.2-rc.9 built from febd13410 (leak scan 0 hits). Install NOT started: the install guard refuses.
Guard output: busy [764088267413000, 364888287954083]. Both runs are created by the service principal of inspire-c98-g1457 (the target App) on my-gcp:
- 364888287954083 "go/inspire - MVP - AI021UC001 Match Duplicate Customer Records - v2" RUNNING since ~47 min
- 764088267413000 dbx_inspire_ai_match_duplicate_customer_records_1df9aba3 RUNNING
The brief forbids installing while a job of the App's service principal runs, and the guard must not be narrowed. I did not cancel runs I do not own.

Step 2 (read only): the brief's lists p1481_gcpfail.txt and p1481_uaefail.txt do not exist on this Arclet (/home/amr.ali/claude/inspire/c97/briefs is absent). Substitute: 10 recent failed my-gcp runs read via get-run-output on task run ids (my-uae not read, nothing submitted):
- 501120011057080 (main): "the notebook has no VALUE_AT_STAKE_FORMULA" -> REQ-1481 class
- 1123945424748503, 1023009194931210 (inspire_task): "Cannot set a DataFrame with multiple columns to the single column rank (_text_and_rank, groupby)" -> group_by class (REQ-1482 candidate)
- 498548355485005 (main): AnalysisException DATATYPE_MISMATCH sum((customer_id IS NULL)) -> other
- 148802341971971 (main): Forbidden missing-value text -> other
- 139806280287838 (main): Invalid top reason ... -> other
- 156216000280760, 628137803281710, 863796136926584: ModuleNotFoundError prophet -> other
- 777660515220460 (readiness): Settings: no step reads act_now_amount ... -> other
No float(None), one-word-domain, SyntaxError/CANNOT_DETERMINE_TYPE or join failure seen in this sample.

Rebuild notes for the next session (work folders are lost on stop):
- wheels: python3 ~/inspire_kit/build_via_proxy.py app/agent/release --out OUT --profile my-gcp --cache ~/inspire_kit/cache; then mkdir A && tar xf OUT/inspire-assets.tar -C A (rc_release --assets needs the EXTRACTED folder).
- python3 app/agent/release/rc_release.py v1.6.2-rc.9 . . --assets A --dry-run (the tag must equal the agent version v1.6.2); then ln -s v1.6.2-rc.9-dry work/v1.6.2-rc.9.
- drive_install.py needs databricks-sdk: python3 -m venv V; V/bin/pip install databricks-sdk; run drive_install.py with V/bin/python.
- settings: rcset_p1481.json (my-gcp, catalog c98_wk8_inst, schema c98_p1481_inst, scratch_app inspire-c98-g1457).

Rows
REQ-1481 BLOCKED install waits on running App-SP runs 364888287954083 and 764088267413000 (my-gcp)
REQ-1482 BLOCKED same
REQ-1483 BLOCKED same
REQ-1484 BLOCKED same
REQ-1485 BLOCKED same
WAITING 364888287954083 my-gcp when runs 364888287954083 and 764088267413000 are terminal: rebuild per notes, install on inspire-c98-g1457, then do steps 3 to 5
