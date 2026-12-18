# q409n result (REQ-409, High)

On dev already: REQ-418 (commit 759a0c82d) removed run-as-me. Inspire reads, checks and launches as the App service principal, so a person who is not the installer can start Discover/Build, and the Genie Code check uses the run identity. Missing: no code. The REQ-409 ledger row is still OPEN and should be closed as superseded by REQ-418.

Closing grep on origin/dev 86ad7a2fa (app/, excluding node_modules, test, docs): INSPIRE_RUN_AS_PERSON|runAsRuns|run_as = bool|runAsUnchecked -> 0 hits. Only allow_builder_run_as (builder SP) remains in installer/inspire_setup.py.
Fail-first coverage of the replacement: backend/test/spIdentity.test.js (7 tests, incl. "a build job is created and started with the App token: no run-as flag") and installer ServicePrincipalOnlyTest in installer/test/test_setup.py.
Tests NOT re-run here: app/node_modules is not installed and pytest is absent on this Arclet; the coordinator's serverless CI is the proof.

REQ-409 1440x900 BLOCKED not walkable: the run-as-me mode it describes no longer exists, so there is nothing to screenshot; the non-installer-starts-a-run behaviour belongs to the REQ-418 live walk (REQ-418 is still BUILDING on the ledger).
REQ-409 1280x800 BLOCKED not walkable: same reason; no App, job or other asset created (D-33: nothing to delete).

DONE as superseded by REQ-418 (code and tests on dev, not live-walked).
