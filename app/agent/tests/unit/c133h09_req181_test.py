"""REQ-181 (ALREADY-ON-DEV, row-named): a zero-exception controls run publishes its App in one round, and a refusal Genie cannot fix
stops after one repeat. Re-runs the real App-round tests of rc2_zero_drivers_test (real Genie loop, file-writing runner)."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from rc2_zero_drivers_test import (  # noqa: E402,F401
    test_a_monitor_app_whose_drivers_chart_reads_the_companion_table_publishes_in_one_round,
    test_a_monitor_app_settles_only_the_drivers_mark_and_keeps_every_other_chart_as_written,
    test_a_monitor_app_keeps_a_drivers_chart_that_reads_the_output_table,
    test_a_decision_queue_app_refused_with_the_same_problems_twice_stops_without_a_third_round,
    test_a_refusal_that_changes_between_rounds_is_not_stopped,
)
