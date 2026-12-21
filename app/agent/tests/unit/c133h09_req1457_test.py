"""REQ-1457 (ALREADY-ON-DEV, row-named): an MVP build with Alert ticked plans the alert step, and an Alert with no recipient is refused
up front, never silently dropped. The non-workspace recipient refusal is the backend test c133h09_req1457.test.js."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from v140_implement_test import test_halert2_a_first_build_with_alert_ticked_plans_the_alert_step  # noqa: E402,F401
