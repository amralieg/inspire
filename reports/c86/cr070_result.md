REQ-070 PARTIAL: dev CI (eab04e5e7 run 50500937622) was red; on dev 6e18ce464 these backend reds are now green locally (inspireSetup 15/16, pluralText 13/13 incl, showcaseRoutes green).
APP 326a9c123: root cause 1: installer declared DEPLOY/COMPUTE_WAIT_MINUTES etc. as one tuple assignment, invisible to the installer test loader (NameError); split into single assignments (closing check: no module-level tuple assignment left). Fixes 6 inspireSetup tests.
APP 326a9c123: root cause 2: walk messages with "(s)" plurals (walk593g3, walk594h) reworded; walk433 and probe104 (probes of routes REQ-523 removed, called by nothing) deleted so the route guard passes.
BLOCKED on decided tests (no assertion edits allowed; each follows a deliberate commit, needs the Opus-reviewed D-n change):
- inspireSetup.test.js "the installer gives the app service principal volumes..." expected call list lacks the REQ-1476 inspire_output mkdirs/CAN_MANAGE calls.
- inspireOwnIdentity.test.js "the identity rides the implement job parameters..." and req593ReadableTables.test.js "REQ-593d/593e: the launch hands the job the tables..." build params with no Business Name; REQ-1478 now refuses that.
NOT FIXED / NOT LOOKED AT (still red in run 50500937622): leak scan hits (52 added lines, 88 commit messages), frontend unit L6c small-text in shared, SaveButton disabled-reason deep-equal, liveWalkDryRun timeout, browser T-592-UI-01, GR-5, C47-B12 overflow 23px, REQ-806 slow CPU, python test_serverless_ci abortmod.
NOT-WALKED: no live proof needed for these test-side fixes. GitHub CI for this branch not yet run.
BLOCKED decided-test edits needed for 3 backend tests, plus 9 other reds untouched
