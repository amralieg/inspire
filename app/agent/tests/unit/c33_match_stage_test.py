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
    inst._tracking_table_name = None
    inst._emit_pipeline_status = lambda **kw: steps.append(kw) or len(steps)
    inst._run_match_phase_one()
    done = {s["step_name"]: s for s in steps if s["stage_name"] == agent_ns["MATCH_STAGE"] and s["sub_step_name"] == "Complete"}
    assert sorted(done) == ["Match 1", "Match 2"], "one Match step per typed use case, whatever the Good bar kept"
    assert done["Match 1"]["result_json"]["status"] == "partly matched"
    assert done["Match 2"]["result_json"]["status"] == "not matched"


def _planned_inst(agent_ns):
    inst = make_inst(agent_ns)
    inst.run_plan = dict(plan_with({"ref": "1", "text": "Track order amount trends"}), order=2)
    inst._match_scan = lambda: list(COLUMNS)
    inst._match_run_user_use_cases = lambda plan, columns, schema, context: [
        {"ref": "1", "Name": "Track order amount trends", "status": agent_ns["INSPIRE_ASSIGNED"], "selection_mark": "not selected: kept as you typed it"}]
    inst.atomic_writer = object()
    inst._emit_pipeline_status = lambda **kw: 1
    return inst


def test_a_planned_match_run_writes_its_cards_where_review_reads_use_cases(agent_ns):
    inst = _planned_inst(agent_ns)
    written = []
    inst._tracking_replace_session = lambda use_cases: written.append(list(use_cases))
    inst._run_match_phase_one()
    assert len(written) == 1 and [uc["Name"] for uc in written[0]] == ["Track order amount trends"], "Review reads __inspire_usecases"
    assert written[0][0]["No"], "a planned run's rows carry its own AI number"


def test_the_launch_params_of_a_match_plan_are_read_as_match_mode_with_the_typed_use_cases(agent_ns):
    plan = dict(plan_with({"ref": "3", "text": "Customer lifetime value", "tables": ["main.sales.customers"]}), plan_id="pending-x", session_id="9")
    instructions = f"{agent_ns['INSPIRE_RUN_PLAN_LINE']}pending-x"
    assert agent_ns["inspire_run_plan_id"](instructions) == "pending-x"
    assert agent_ns["inspire_run_plan_problems"](plan, "pending-x", 9) == []
    assert agent_ns["inspire_operation_run_type"]("Match Use Cases") == agent_ns["INSPIRE_RUN_TYPE_MATCH"]
    assert plan["user_use_cases"][0]["text"] == "Customer lifetime value"


def test_a_match_run_never_ends_with_the_discover_good_bar_wording(agent_ns):
    """RC7W-W2-10: the Good bar is a Discover filter; a Match run keeps the typed use cases, so its exit is not "no use case was found"."""
    inst = _planned_inst(agent_ns)
    inst.quality_bar_outcome = {"mode": "Good", "found": 0, "meets": 0, "empty_tables": []}
    inst.operation = agent_ns["MATCH_OPERATION"]
    assert inst._quality_bar_warning() == ""
    inst.operation = "Discover Use Cases"
    assert "Good bar" in inst._quality_bar_warning()


def test_a_planned_match_run_numbers_the_typed_cards_before_the_scorer_reads_them(agent_ns):
    """RC7W-D2-01: the combined scorer keys its answers by "No"; an unnumbered card was never scored ("0/1 UC scored") and the Good
    bar then had nothing to keep. Every typed card reaches the scorer with its own number, and an answer keyed by it is read."""
    from a07_match_parity_test import Spy
    inst = make_inst(agent_ns)
    inst.run_plan = dict(plan_with({"ref": "1", "text": "Track order amount trends"}, {"ref": "2", "text": "Order amount by customer region"}), order=3)
    spy = Spy(agent_ns, inst)
    seen = []
    inst._score_combined_value_and_quality = lambda use_cases, **kw: seen.extend(dict(uc) for uc in use_cases) or use_cases
    inst._match_run_user_use_cases(inst.run_plan, COLUMNS, [], {})
    assert spy.calls and [uc["Name"] for uc in seen] == ["Track order amount trends", "Order amount by customer region"]
    numbers = [str(uc.get("No") or "") for uc in seen]
    assert all(numbers) and len(set(numbers)) == 2, f"each typed card reaches the scorer with its own number: {numbers}"
    answer = [{"use_case_id": n, "quality_label": "Medium", "quality_score": 3, "priority_score": 5} for n in numbers]
    import json
    assert sorted(inst._parse_combined_score_response(json.dumps(answer), seen)) == sorted(numbers)
