g293 result (REQ-293)
Step 1: the fix landed on origin/dev earlier (INT2: implement_keep_grouping, money_label_problems; unit test app/agent/tests/unit/p89_money_peers_test.py); merged into dev at fb6fad74e. Ledger row stays HANDOFF/OPEN: live proof owed (earlier walk c104w30r4sr2s BLOCKED: no money-measure peer-comparison use case existed).
Build: dry-run release v1.6.2-rc.9 from origin/dev cbd61fded, wheels via internal proxy, leak scan 0 hits.
Install: installer run 7053366542174 on my-gcp, scratch App inspire-c98-g293, catalog c98_data1410g, folder c98g293 (settings ~/rcset_g293.json, venv ~/c98w/g293/venv; uncommitted, Arclet-local).
Next: when run ends SUCCESS, confirm App RUNNING and no job of its service principal active, then walk: discovery on a peer-comparison use case, money-measure vibe rebuild, check it keeps the peer grouping and publishes (1440x900 and 1280x800, screenshots, 0 console errors). D-33 cleanup of App, jobs, schema at the end.
Run 7053366542174 (my-gcp) INTERNAL_ERROR: installer task failed in step_create_app_and_find_sp: 'Workspace 8259555029405006 has reached the maximum limit of 100 apps.' Infrastructure quota, not a product failure; my-gcp holds 100 apps of other builders (not mine to delete).
Resubmitting once on my-aws (installer, scratch App inspire-c98-g293r1, catalog amr_ali_cat), per the g293r1 infrastructure rule.
Build: dry-run release v1.6.2-rc.9 from branch head, leak scan 0 hits; settings ~/rcset_g293r1.json and work ~/c98w/g293r1/it (Arclet-local, uncommitted); scratch App inspire-c98-g293r1, catalog amr_ali_cat, folder c98g293r1, warehouse 7c313dcbcd3119c1.
Installer run 91275265658762 submitted on my-aws.
WAITING 91275265658762 my-aws check the installer run result; if SUCCESS confirm App inspire-c98-g293r1 RUNNING with no active job of its service principal, then walk REQ-293 (peer-comparison discovery, money vibe rebuild) at 1440x900 and 1280x800; D-33 cleanup of App, jobs, schema at the end
