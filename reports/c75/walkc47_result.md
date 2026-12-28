# walkc47: live walks REQ-C47-004 and REQ-800 on a pinned build
Ledger: REQ-800 row is on dev (OPEN); REQ-C47-004 has no row in the public ledger (only code and tests: shell_agent.py chip guard, rc2_ask_scope_test.py). origin/dev contains the REQ-800 fix (scratch/c74_opus800 via merge ae712f205 of c75_opus800m); dev tip at build c7841cd1b.
Build: v1.6.2 release built from dev c7841cd1b (release.py build; assets tar sha256 f96a5fe5 reused from the earlier release volume, identical). Installer run 387789912250740 on my-gcp, App inspire-c81-walkc47 (https://inspire-c81-walkc47-8259555029405006.gcp.databricksapps.com), local_files=1.
C47-004 NOT-RUN: install still RUNNING after 8 min; the walk needs a published MVP App (a session with an MVP), not yet found or built
REQ-800-W09 NOT-RUN 1440x900 and 1280x800: waits on install
REQ-800-vibe-adds-feature NOT-RUN: waits on install and an MVP session
Cleanup: nothing deleted; kept App inspire-c81-walkc47 and workspace folder inspire_install/c81_walkc47 for the walks.
WAITING 387789912250740 when TERMINATED SUCCESS: probe served asset hash vs build (probe800.mjs), find or build a session with an MVP, then submit journey.mjs (W09) and a chip/vibe walk at both viewports via submit_walk.py
