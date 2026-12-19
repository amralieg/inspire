# c104w86c1 result (REQ-071, REQ-080, REQ-133)

Continuation of c104w86 (rows below copied from its result: findings only, not walked live yet).

REQ-071 BLOCKED not walked live. On dev: 202b7719d (leak step scans commit messages only after dev) and the fix071 result, whose CI leak step was green on its tip (workflow_dispatch). The ledger proof, the CI leak job green on a dev push, was not re-checked here.
REQ-080 BLOCKED not walked live. On dev: capped counts in shell_sql.py, pinned by c47pin_req080_test.py (71 passed in q080n). Missing: the live 10M-record walk. It needs a walk script and a 10M-row fixture; none exists.
REQ-133 BLOCKED not walked live. On dev: fit_text_limits in shell_sql.py (44e1a77bc, test b8612ba06), 26 tests passed in q133n. The trigger is a model-generated question over 240 characters, which the UI cannot force.

Progress (c104w86c1, profile my-aws, catalog amr_ali_cat, warehouse 7c313dcbcd3119c1): wheels built (build_via_proxy.py), dry-run release v1.6.2-rc.9 built from branch head 68645c4ff (rc_release.py --dry-run, leak scan 0 hits), installer job submitted: run 570212470428132 on my-aws, scratch App inspire-c98-c104w86c1.
Created for D-33 cleanup: App inspire-c98-c104w86c1, workspace folder /Users/<me>/c98c104w86c1, installer-created schema in amr_ali_cat (named in installer output). Settings: ~/rcset_c104w86c1.json; work: ~/c98w/c104w86c1 (it/venv holds databricks-sdk; run drive_install.py with it/venv/bin/python).
Next: when the run ends, read installer_out.txt (work/v1.6.2-rc.9/installer_out.txt), prove setup wizard skipped, create fixture schema c98_c104w86c1_src (3-4 tables) in amr_ali_cat, walk rows at 1440x900 and 1280x800, D-33 cleanup.
WAITING 570212470428132 my-aws read install result, prove wizard skipped, build fixture, walk REQ-071/080/133, cleanup
