kreq329 continuation of c104w84c1r6 (BLOCKED carried), w329r3sr5 (notebook-level PASS), earlier w329 walks.
Step 1: origin/dev 3814bbfd0 already satisfies the row. Fix commits on dev: 84bc0c25b (group_by takes only the widget value; v329 test 5 fail-pre, pass-post), 8e71393e0, e80ada8d6 (a10_ports b1-b3). Closing grep (earlier w329r3sr5 on generated notebooks): the only group_by assignment is dbutils.widgets.get("group_by"), no other site. No new code needed, lines added/removed: src 0/0, tests 0/0.
Re-run today on origin/dev 3814bbfd0: tests/unit/v329_grouping_wins_test.py + tests/unit/a10_ports_test.py = 14 passed.
Step 3: REQ-329 NOT-WALKABLE the Discover/forecast fixtures on my-gcp (AI001UC*, AI002UC001, AI002UC002, four fixture tables) show no Grouping step in the wizard (no [data-grouping-choice]), so a chosen non-default Grouping cannot be selected live; walks w329r3s..r3sr5 and c104w84c1r4-r6 all ended with this. A use case with groupable results is needed; the passing tests on dev are the proof. No App, job, schema or folder created in this run, so no D-33 cleanup.
Separate issue (not REQ-329, not re-run per REQ-1427): AI002UC002 readiness fails "Settings: no step of this notebook reads flag_segments" (check in app/agent/agent/inspire_lib.py).
REQ-329 PASS 3814bbfd0 unit proof a10_ports_test b1-b3 + v329 test 5 on current dev; live NOT-WALKABLE as above
DONE a0fddba75
