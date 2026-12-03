"""c33 (RC7W-W2-07, REQ-762): a planned Match run writes its Match stage step for every typed use case, even when the Good bar
leaves none of them selected (Discover found 0 above the bar). The Monitor boxes and the Review panel read these steps."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from a07_match_parity_test import COLUMNS, make_inst, plan_with  # noqa: E402


def test_a_planned_match_run_writes_a_match_step_per_use_case_when_the_good_bar_keeps_none(agent_ns):
    inst = make_inst(agent_ns)
    inst.run_plan = plan_with({"ref": "1", "text": "Track order amount trends"}, {"ref": "2", "text": "Unrelated moon landing"})
    inst._match_scan = lambda: list(COLUMNS)
    inst._match_run_user_use_cases = lambda plan, columns, schema, context: [
        {"ref": "1", "Name": "Track order amount trends", "status": agent_ns["INSPIRE_ASSIGNED"], "selection_mark": "not selected: kept as you typed it"},
        {"ref": "2", "Name": "Unrelated moon landing", "status": "no supporting data"}]
    steps = []
    inst.atomic_writer = object()
    inst._emit_pipeline_status = lambda **kw: steps.append(kw) or len(steps)
    inst._run_match_phase_one()
    done = {s["step_name"]: s for s in steps if s["stage_name"] == agent_ns["MATCH_STAGE"] and s["sub_step_name"] == "Complete"}
    assert sorted(done) == ["Match 1", "Match 2"], "one Match step per typed use case, whatever the Good bar kept"
    assert done["Match 1"]["result_json"]["status"] == "partly matched"
    assert done["Match 2"]["result_json"]["status"] == "not matched"
