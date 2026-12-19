# g530 REQ-530 (umbrella: UX "love the app", lanes REQ-531..536)
REQ-530 FAIL scratch/c98_g530 d28e84d1d origin/dev: row is an umbrella with no acceptance check of its own; it closes only when its lanes close. Ledger on origin/dev: REQ-531 BUILDING, REQ-534 BUILDING, REQ-532, REQ-533, REQ-535, REQ-536 OPEN. Not a duplicate or superseded row; no earlier fix satisfies it.
Evidence of earlier attempts: c104w39r3 (commit 7e95976a9) recorded REQ-530/527/534 FAIL: no live walk possible because the Build MVP stopped with ImplementBlocked ("the pages of the App ... could not be read ... Path doesn't exist") for a domain App left behind by another session.
Root cause analysis (not fixed here, no repro run): _implement_app_host (app/inspire_lib.py ~69375) re-raises the unreadable-source error whenever host["merged"] is true. merged is true when the wizard set a merge target (placementTarget in app/frontend/src/lib/implementWizard.js ~2462 picks any "recommended" domain App from targets.app), so a leftover App whose source folder is gone is chosen as merge host and blocks the build. implement_is_not_found already matches "doesn't exist", so the not-found branch is not the miss.
Suggested separate issue (coordinator to log, not an REQ-530 row): placementTarget / the targets list should skip Apps whose active source folder cannot be read, or the build should fall back to a fresh App with a warning. Needs a repro and a fail-first test in the existing implement tests; not done in this session.
Not worked on: lane rows 531-536, the merge-target fix, any live walk (no generated App can be built until that fix lands).
D-33: nothing created (no App, job, schema, folder).
Lines added/removed: result file only.
DONE 45b32d8f1
