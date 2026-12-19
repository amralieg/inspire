# wb81 live-walk proof for REQ-228 REQ-249 REQ-260 REQ-278 REQ-286
Build: dry-run release v1.6.2-rc.9-dry of origin/dev 484920d7a (code identical to 85941850f; docs-only commits after), scratch App inspire-c98-wb81 on my-gcp, installer run 263670208040731 (RUNNING at 11:59Z). Wheels via the internal proxy; release files in ~/c98w/wb81/work/v1.6.2-rc.9-dry.
Python proofs re-run on this checkout: 51 passed (req249_python_repr_guard, customer_jargon, p70_status_plain, v180_source_access, v236_refusal_sentences_name_no_ids, p85_kpi_note).
Pending after the install: smoke walk at 1440x900 and 1280x800 (served asset hash = build, 0 console errors, no 4xx/5xx), then one NOT-WALKABLE/PASS line per row.
Cleanup (D-33) still owed: App inspire-c98-wb81, installer job, schema in c98_wk8_inst, workspace folder c98wb81.
WAITING 263670208040731 my-gcp when the installer run ends SUCCESS, run smoke.mjs via submit_walk.py on inspire-c98-wb81, record the five rows, then delete the App, job, schema and folder
