# devp11 (REQ-1454 harvest, D-G17-6 4e). Tested SHA e32c4d1626f17b43967e56161967f394d1533fca (origin/dev e32c4d162), profile my-adp (Governor order: my-adp first)
Serverless suite runs submitted via app/scripts/serverless_ci.py:
- py run 100551675929470: req540_focus_designer_test.py, req542_public_focus_spec_test.py, s01_person_reads_test.py (REQ-540, REQ-593a)
- backend run 839281884074939: c28Vibe, c28InfogRoute (REQ-572, REQ-574), req593aAllowedReasons, req593a_identity, discoverAppAccess, routeIdentity, s01RunAgain, s01Snapshot (REQ-593a)
- frontend ui run 44636274907620: req546_547_550_pins.ui, c28Vibe.ui, c28Dialog.ui (REQ-546, REQ-572; screens: tests only, walk at final build)
Rows pending run results; no App, job or schema created by this session (D-33 nothing to delete).
WAITING 100551675929470,839281884074939,44636274907620 my-adp read the three run outputs, write one line per row (REQ-540, REQ-546, REQ-572, REQ-574, REQ-593a), fix any FAIL with a fail-first test, push
