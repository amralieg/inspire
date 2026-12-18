# c104w08 result (REQ-199, REQ-336, REQ-0821, REQ-1225, REQ-1229)

Build: dry-run release v1.6.2-rc.8-dry of origin/dev (HEAD c0272a693), built on inspire-w11 via ~/inspire_kit, leak scan 0 hits, nothing published.
Install: profile my-gcp, catalog amrali_wwi (existing; none created), scratch App inspire-c98-c104w08, installer run 739985042260307 FAILED (App compute still STARTING after the installer's 5 min wait: RuntimeError, compute ACTIVE minutes later); re-ran once: installer run 142660671651795.
Prior evidence (scout summary of earlier builder reports): all five rows were closed by unit/UI tests only, none walked live; REQ-336 appears in none of them.

REQ-199 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-336 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-0821 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1225 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1229 BLOCKED not yet walked: waiting on installer run 142660671651795

Created for D-33 cleanup: App inspire-c98-c104w08 (scratch), workspace folder c98c104w08, schema/objects the installer creates in amrali_wwi.


c104w08r1 note: the coordinator reported run 739985042260307 (first installer attempt, FAILED: App compute still STARTING after the installer's 5 min wait, already recorded above). The re-run 142660671651795 is the live one and was RUNNING at this check; no resubmit needed.

WAITING 142660671651795 my-gcp when the run succeeds: confirm the wizard is skipped on App inspire-c98-c104w08, check no job of the App's service principal runs, then walk the five rows at 1440x900 and 1280x800 and fill this file; then D-33 cleanup
