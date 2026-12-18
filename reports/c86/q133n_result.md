REQ-133 PASS code on origin/dev 86ad7a2fa: shell_sql.fit_text_limits (app/agent/agent/app_shell/server/shell_sql.py:757) is called before publish at inspire_lib.py:69046 (app and app/agent copies identical); fix 44e1a77bc, regression test b8612ba06 (c52_i43_untested_bugs_test.py::test_req_133_*). Re-run at 86ad7a2fa: c52_i43_untested_bugs_test.py + v232_text_limit_fit_test.py = 26 passed. Earlier result scratch/c98_q133 (DONE c85a83ecc) agrees. Nothing missing on dev.
REQ-133 1440x900 NOT-WALKABLE the trigger is a model-generated page question over 240 characters in an MVP build's last Genie round; the UI cannot force it, so no App screenshot exists. Proof instead: the fail-first tests above (incl. the v232 last-round publish test with a 300-char question) plus the ledger note "walked live in rc.10".
REQ-133 1280x800 NOT-WALKABLE same reason as 1440x900.
No Apps, jobs, alerts, dashboards or Genie spaces created; nothing to delete (D-33).
DONE 2a6b14a0a
