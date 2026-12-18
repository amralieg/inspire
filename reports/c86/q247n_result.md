Already on dev: scope_genie_space (app/agent/agent/inspire_lib.py) rewrites both left and right identifiers of every join spec to its scope view (e80ada8d6, fail-first tests df87fddfe). Missing: nothing in code; only a live Genie build proof, which is not a UI step.
REQ-247 1440x900 BLOCKED not walkable: the acceptance is the output of a full Genie build (install, discovery, MVP build, hours; REQ-1088 forbids waiting), no screen shows it. No screenshot taken.
REQ-247 1280x800 BLOCKED not walkable, same reason.
REQ-247 CODE PASS origin/dev 86ad7a2fa: app/agent/tests/unit/rc2_fix_join_scope_test.py 4 passed (pytest, run locally). Join to a table the Genie Agent does not hold still fails (covered by the test).
No App, job, dashboard or Genie space created, nothing to delete (D-33). No code change on this branch.
DONE 52d91669d
