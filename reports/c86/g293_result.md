g293 result (REQ-293)
Step 1: the fix landed on origin/dev earlier (INT2: implement_keep_grouping, money_label_problems; unit test app/agent/tests/unit/p89_money_peers_test.py); merged into dev at fb6fad74e. Ledger row stays HANDOFF/OPEN: live proof owed (earlier walk c104w30r4sr2s BLOCKED: no money-measure peer-comparison use case existed).
Build: dry-run release v1.6.2-rc.9 from origin/dev cbd61fded, wheels via internal proxy, leak scan 0 hits.
Install: installer run 7053366542174 on my-gcp, scratch App inspire-c98-g293, catalog c98_data1410g, folder c98g293 (settings ~/rcset_g293.json, venv ~/c98w/g293/venv; uncommitted, Arclet-local).
Next: when run ends SUCCESS, confirm App RUNNING and no job of its service principal active, then walk: discovery on a peer-comparison use case, money-measure vibe rebuild, check it keeps the peer grouping and publishes (1440x900 and 1280x800, screenshots, 0 console errors). D-33 cleanup of App, jobs, schema at the end.
WAITING 7053366542174 my-gcp check the installer run result; if SUCCESS open App inspire-c98-g293 and start the REQ-293 walk (peer-comparison discovery, money vibe rebuild)
