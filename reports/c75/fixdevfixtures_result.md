reqAud01dDiscoverReview-monitor FIXED origin/dev: 0 !== 1 (fail); with mayEdit: true on the fixture SESSION: pass 4, fail 0. No other monitor fixture asserts the auto-value PUT (closing grep).
test_starter-data-catalogs-widget FIXED origin/dev: RuntimeError entry raised on None; fake run now returns {"ready": True}: test_starter.py 49 passed, 2 skipped. Fake in test_redact.py already returns via setup.run (unchanged).
NOTE not fixed, outside brief: test_redact.py::test_the_workspace_installer_failing_with_an_http_error... also fails on origin/dev ("Setup incomplete" not in printed); different cause, not the None-return pattern.
Diff stat: 2 files, 7 insertions, 2 deletions. git diff -U0 | grep assert on the py file: empty. No line containing assert or expect changed in the mjs file.
DONE ea54bdc7f
