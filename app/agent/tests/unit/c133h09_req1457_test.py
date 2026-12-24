"""REQ-1457 (ALREADY-ON-DEV, row-named): an MVP build with Alert ticked plans the alert step, and an Alert with no recipient is refused
up front, never silently dropped. The non-workspace recipient refusal is the backend test c133h09_req1457.test.js."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from v140_implement_test import test_halert2_a_first_build_with_alert_ticked_plans_the_alert_step  # noqa: E402,F401

from v140_implement_test import VALID  # noqa: E402


def test_req1457_alert_is_built_when_ticked_on_a_later_edit_and_absent_when_not(agent_ns):
    validate, plan_fn = agent_ns["validate_implement_spec"], agent_ns["implement_plan"]
    plain = validate(dict(VALID, outputs=dict(VALID["outputs"], alert=False)))[0]
    ticked = validate(dict(VALID, outputs=dict(VALID["outputs"], alert=True, alert_recipients=["owner@example.com"])))[0]
    assert "alert" not in plan_fn(None, plain, {}, has_built_notebook=False)["build"]
    plan = plan_fn(plain, ticked, {"dashboard": "d1", "genie_space": "g1", "app": "churn-desk", "preview_run_id": 9}, has_built_notebook=True)
    assert "alert" in plan["build"]
