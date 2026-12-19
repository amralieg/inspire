# devp11 (REQ-1454 harvest, D-G17-6 4e). Tested SHA e32c4d1626f17b43967e56161967f394d1533fca (origin/dev e32c4d162), profile my-adp (Governor order: my-adp first)
Serverless suite runs submitted via app/scripts/serverless_ci.py:
- py run 100551675929470: req540_focus_designer_test.py, req542_public_focus_spec_test.py, s01_person_reads_test.py (REQ-540, REQ-593a)
- backend run 839281884074939: c28Vibe, c28InfogRoute (REQ-572, REQ-574), req593aAllowedReasons, req593a_identity, discoverAppAccess, routeIdentity, s01RunAgain, s01Snapshot (REQ-593a)
- frontend ui run 44636274907620: req546_547_550_pins.ui, c28Vibe.ui, c28Dialog.ui (REQ-546, REQ-572; screens: tests only, walk at final build)
Rows pending run results; no App, job or schema created by this session (D-33 nothing to delete).
REQ-540 PASS py run 100551675929470 my-adp, 22 passed 0 failed (req540_focus_designer, req542_public_focus_spec, s01_person_reads), sha e32c4d162
REQ-593a PARTIAL py part PASS (run 100551675929470, 22 passed); backend part pending run 872642716268823 my-gcp
REQ-546 PENDING ui tests run 322097870808117 my-gcp (screen: tests only, walk at final build)
REQ-572 PENDING backend 872642716268823 + ui 322097870808117 my-gcp (walk at final build)
REQ-574 PENDING backend run 872642716268823 my-gcp
Infra note: my-adp runs 839281884074939 (backend) and 44636274907620 (frontend) INTERNAL_ERROR before any test: 'node' Exec format error / 'npm' not found on the serverless image; not a product failure; resubmitted once on my-gcp. No App, job or schema created (D-33 nothing to delete).
WAITING 872642716268823,322097870808117 my-gcp read both run outputs, write final lines for REQ-546, REQ-572, REQ-574, REQ-593a, fix any FAIL with a fail-first test, push
