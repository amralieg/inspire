# hz05 (D-LEAK-1, REQ-431, REQ-456-status, REQ-460, REQ-468)
Build: dry-run v1.6.2-rc.9 from dev 77dfb9587 (has febd13410), assets sha256 7a61d4be..., installed onto existing App inspire-c98-c104w74s6 on my-aws via ~/rcset_hz05.json (workspace folder c98hz05). Installer run 291826515978554.
D-LEAK-1 NOT-WALKABLE no product surface. dev 77dfb9587: fix 16a55b910; app/backend/test/noCompanyNames.test.js 11/11 pass; app/agent/tests/unit/ledger_leak_gate_test.py 39 passed. Leaked commit 93d47abc1 on the public repo needs a force-push or GitHub cache purge: SKIPPED-DESTRUCTIVE, only Amr can allow it.
REQ-431 NOT-WALKABLE umbrella gate (107-feature e2e matrix), no e2e_matrix file in the tree, ledger says not in RC2 scope; each member row is walked on its own row.
REQ-468 NOT-WALKABLE dated go-live commitment (22 Nov), git grep REQ-468 over app/backend, app/frontend/src, app/agent finds no code site.
REQ-456-status PENDING installer run; next: SHOW GRANTS on amr_ali_cat for account users, smoke walk at 1440x900 and 1280x800, compare served hash.
REQ-460 PENDING installer run; next: find two built use cases sharing an App on the App, then walk460.mjs.
WAITING 291826515978554 my-aws on SUCCESS: databricks apps get inspire-c98-c104w74s6 (RUNNING), served hash vs build, then SHOW GRANTS, smoke walk via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks), walk460 if a shared-App pair exists; D-33 nothing created except local scratch
