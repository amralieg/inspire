"""c33 (RC7W-W2-07, REQ-762): a planned Match run writes its Match stage step for every typed use case, even when the Good bar
leaves none of them selected (Discover found 0 above the bar). The Monitor boxes and the Review panel read these steps."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from a07_match_parity_test import COLUMNS, make_inst, plan_with  # noqa: E402


class FakeSpark:
    def __init__(self):
        self.calls = []

    def sql(self, statement, args=None):
        self.calls.append((statement, dict(args or {})))
        return self

    def collect(self):
        return []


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
    inst.spark, inst.inspire_database = FakeSpark(), "cat.db"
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
    inst.spark, inst.inspire_database = FakeSpark(), "cat.db"
    return inst


def test_a_planned_match_run_writes_one_match_row_per_typed_use_case_where_match_result_reads_it(agent_ns):
    """RC7W-W2-12 / D2-01: /api/inspire/match/result reads __inspire_match (verdict, confidence, report_json); with no row per typed use
    case the Monitor stays "still matching" and Review has no Accept. Live: 5 typed, 1-4 matched, 5 not matched, 0 rows written."""
    import json
    inst = _planned_inst(agent_ns)
    inst.run_plan = dict(plan_with(*({"ref": str(n), "text": f"Use case {n}"} for n in range(1, 6))), order=2)
    assigned = agent_ns["INSPIRE_ASSIGNED"]
    inst._match_run_user_use_cases = lambda plan, columns, schema, context: [
        {"ref": "1", "Name": "Use case 1", "status": assigned},
        {"ref": "2", "Name": "Use case 2", "status": assigned, "selection_mark": "not selected: kept as you typed it"},
        {"ref": "3", "Name": "Use case 3", "status": assigned}, {"ref": "4", "Name": "Use case 4", "status": assigned},
        {"ref": "5", "Name": "Use case 5", "status": "no supporting data"}]
    inst._tracking_replace_session = lambda use_cases: None
    inst._run_match_phase_one()
    rows = [args for statement, args in inst.spark.calls if statement.startswith("INSERT INTO") and "__inspire_match " in statement]
    assert sorted(int(r["n"]) for r in rows) == [1, 2, 3, 4, 5], "one __inspire_match row per typed use case"
    by_no = {int(r["n"]): r for r in rows}
    assert [by_no[n]["verdict"] for n in range(1, 6)] == ["full", "partial", "full", "full", "none"]
    for n, row in by_no.items():
        report = json.loads(row["report"])
        assert int(report["input_no"]) == n and report["name"] == f"Use case {n}" and report["verdict"] == row["verdict"]
        assert isinstance(report["pieces"], list) and report["confidence"] == row["conf"]
        assert n == 5 or report.get("use_case_id"), "a matched typed use case names the use case id it became"
    assert len({json.loads(by_no[n]["report"])["use_case_id"] for n in range(1, 5)}) == 4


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


def test_the_plan_the_match_start_route_writes_is_usable_with_a_typed_business_name_and_no_tables(agent_ns):
    """REQ-579: matchRoutes.js writes domain = the typed business name (words and spaces) and core_tables [] for a Match run (the JS validator exempts both)."""
    plan = dict(plan_with(), plan_id="match-9", session_id="9", domain="Walk Retail", core_tables=[])
    assert agent_ns["inspire_run_plan_problems"](plan, "match-9", 9) == []
    assert agent_ns["inspire_run_plan_problems"](dict(plan, run_type="Discover"), "match-9", 9) == [
        "domain must be one word", "core_tables must be a list of unique catalog.schema.table names (at least one)"]
    assert agent_ns["inspire_run_plan_problems"](dict(plan, core_tables=["a.b", "a.b"]), "match-9", 9), "a Match plan's table list keeps its shape"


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


def test_the_match_step_status_follows_the_scored_verdict_not_the_card(agent_ns):
    """REQ-764: a card the Good bar kept ('matched') whose model verdict is partial must not show 'Matched' on its box."""
    inst = _planned_inst(agent_ns)
    inst._match_run_user_use_cases = lambda plan, columns, schema, context: [
        {"ref": "1", "Name": "Track order amount trends", "status": agent_ns["INSPIRE_ASSIGNED"]}]
    inst._tracking_replace_session = lambda use_cases: None
    inst.ai_agent = object()
    inst._match_one = lambda *a: {"verdict": "partial", "confidence": 55, "inspire_match_score": 5, "pieces": []}
    steps = []
    inst._emit_pipeline_status = lambda **kw: steps.append(kw) or len(steps)
    inst._run_match_phase_one()
    done = [s for s in steps if s["stage_name"] == agent_ns["MATCH_STAGE"] and s["sub_step_name"] == "Complete"]
    assert [s["result_json"]["status"] for s in done] == ["partly matched"]
