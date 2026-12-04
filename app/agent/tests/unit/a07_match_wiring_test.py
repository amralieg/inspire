"""A07 G3 + G4 wiring (REQ-587, REQ-589; review findings F1-F3 on 1102a6ea9).

F1: Discover's run() reaches every candidate stage only through _run_candidate_stages (one sequence, one owner).
F2: the Match path calls _match_run_user_use_cases when the run plan carries user use cases; no plan keeps today's path.
F3: "Match Run" / "Discover Run" reach the persisted run facts (the session results and the closing step row).
Fail-first; the builder never edits them.
"""
import os
import re
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from a07_match_parity_test import COLUMNS, LIB, make_inst, plan_with  # noqa: E402


def _discover_run_body():
    with open(LIB, encoding="utf-8") as handle:
        source = handle.read()
    cls = source.split("\nclass DatabricksInspire", 1)[1]
    return "".join(cls.split(f"\n    def {name}(self):\n", 1)[1].split("\n    def ", 1)[0] for name in ("run", "_run_core"))


# F1. one call path for the candidate stages
def test_discover_run_calls_no_candidate_stage_directly(agent_ns):
    body = _discover_run_body()
    direct = [name for name in agent_ns["INSPIRE_CANDIDATE_STAGES"] if re.search(rf"self\.{name}\(", body)]
    assert direct == [], f"run() still calls these stages itself instead of through _run_candidate_stages: {direct}"


def test_discover_run_goes_through_the_shared_stage_method_as_a_discover_run():
    body = _discover_run_body()
    calls = re.findall(r"self\._run_candidate_stages\((.*?)\)\n", body, flags=re.S)
    assert calls, "run() never calls self._run_candidate_stages"
    assert all("INSPIRE_RUN_TYPE_DISCOVER" in call for call in calls)


def test_the_stage_runner_covers_every_stage_in_order_across_its_calls(agent_ns):
    gate, value = agent_ns["INSPIRE_CANDIDATE_GATE_STAGES"], agent_ns["INSPIRE_CANDIDATE_VALUE_STAGES"]
    assert tuple(gate) + tuple(value) == tuple(agent_ns["INSPIRE_CANDIDATE_STAGES"])
    body = _discover_run_body()
    assert "stages=INSPIRE_CANDIDATE_GATE_STAGES" in body and "stages=INSPIRE_CANDIDATE_VALUE_STAGES" in body


def test_a_hook_wraps_a_stage_without_changing_the_order(agent_ns):
    inst = make_inst(agent_ns)
    calls = []
    for name in agent_ns["INSPIRE_CANDIDATE_STAGES"]:
        def stage(*args, _name=name, **kwargs):
            calls.append(_name)
            ucs = kwargs.get("use_cases", args[0] if args else [])
            return (ucs, ["r"]) if _name in ("_measure_scheduled", "_select_scored_use_cases") else ucs
        setattr(inst, name, stage)
    seen = {}

    def around(call, ucs):
        seen["raw"] = call(ucs)
        return seen["raw"][0]
    out = inst._run_candidate_stages([{"Name": "a"}], [], {}, agent_ns["INSPIRE_RUN_TYPE_DISCOVER"],
                                     hooks={"_select_scored_use_cases": around})
    assert calls == list(agent_ns["INSPIRE_CANDIDATE_STAGES"])
    assert seen["raw"][1] == ["r"], "the hook sees the stage's own result (e.g. the selection rejects)"
    assert [uc["Name"] for uc in out] == ["a"]


def test_a_hook_may_skip_its_stage(agent_ns):
    inst = make_inst(agent_ns)
    calls = []
    for name in agent_ns["INSPIRE_CANDIDATE_STAGES"]:
        setattr(inst, name, lambda *a, _n=name, **k: calls.append(_n) or (
            (k.get("use_cases", a[0] if a else []), []) if _n in ("_measure_scheduled", "_select_scored_use_cases")
            else k.get("use_cases", a[0] if a else [])))
    inst._run_candidate_stages([{"Name": "a"}], [], {}, agent_ns["INSPIRE_RUN_TYPE_DISCOVER"],
                               hooks={"_measure_scheduled": lambda call, ucs: ucs})
    assert "_measure_scheduled" not in calls


# F2. the Match path calls the plan entry
def _match_inst(agent_ns, plan):
    inst = make_inst(agent_ns)
    inst.run_plan = plan
    inst._match_scan = lambda: list(COLUMNS)
    inst.got = []
    inst._tracking_table_name = None
    inst.spark, inst.inspire_database = type("Spark", (), {"sql": lambda self, *a, **k: self})(), "cat.db"

    def entry(plan, columns, schema, context):
        inst.got.append((plan, columns))
        return [{"ref": "r1", "run_type": agent_ns["INSPIRE_RUN_TYPE_MATCH"]}]
    inst._match_run_user_use_cases = entry
    return inst


def test_a_plan_with_user_use_cases_runs_the_plan_entry(agent_ns):
    plan = plan_with({"ref": "r1", "text": "Track order amount trends"})
    inst = _match_inst(agent_ns, plan)
    inst._match_read = lambda *a: pytest.fail("a planned Match run takes its use cases from the plan, not the typed-input table")
    inst._run_match_phase_one()
    assert inst.got == [(plan, list(COLUMNS))]
    assert [{k: c[k] for k in ("ref", "run_type")} for c in inst.match_run_cards] == [{"ref": "r1", "run_type": "Match Run"}]


def test_must_keep_no_plan_keeps_todays_path(agent_ns):
    inst = _match_inst(agent_ns, None)
    inst._match_read = lambda *a: []
    inst._match_ref = lambda table: table
    with pytest.raises(RuntimeError, match="No typed use cases"):
        inst._run_match_phase_one()
    assert inst.got == []


def test_must_keep_a_plan_without_user_use_cases_keeps_todays_path(agent_ns):
    inst = _match_inst(agent_ns, plan_with())
    inst._match_read = lambda *a: []
    inst._match_ref = lambda table: table
    with pytest.raises(RuntimeError, match="No typed use cases"):
        inst._run_match_phase_one()
    assert inst.got == []


# F3. the label reaches the persisted run facts
class Writer:
    def __init__(self, ns):
        self.steps, self.flushed = [], []
        self.enabled = True
        self.session_id = 5150
        self._session_writer = None
        self._finalize_pipeline = ns["AtomicWriter"].finalize_pipeline

    def emit_step(self, **kwargs):
        self.steps.append(kwargs)

    def flush_pending(self, **kwargs):
        self.flushed.append(kwargs)

    def _console_log(self, *a, **k):
        pass

    def finalize_pipeline(self, *args, **kwargs):
        return self._finalize_pipeline(self, *args, **kwargs)


def _finalize(agent_ns, operation, success=True):
    inst = make_inst(agent_ns)
    inst.operation = operation
    inst.atomic_writer = Writer(agent_ns)
    inst.ai_agent = None
    inst.json_file_path = None
    inst.match_run_cards = [{"ref": "r1"}, {"ref": "r2"}]
    inst._close_ailogs_safely = lambda: None
    inst._merge_run_outcome_into_results = lambda: {"run_status": "success"}
    inst._close_open_steps = lambda *a, **k: []
    inst.run_exit_value = lambda: ""
    inst._emit_pipeline_status = lambda **kwargs: inst.atomic_writer.emit_step(**kwargs)
    inst.finalize_atomic_writer(success=success, error_message="" if success else "boom")
    return inst.atomic_writer


@pytest.mark.parametrize("operation_key, label", [("MATCH_OPERATION", "Match Run"), (None, "Discover Run")])
def test_the_persisted_results_and_closing_step_carry_the_run_type(agent_ns, operation_key, label):
    operation = agent_ns[operation_key] if operation_key else agent_ns["INSPIRE_OPERATIONS"][0]
    writer = _finalize(agent_ns, operation)
    assert writer.flushed and writer.flushed[-1]["final_results_json"]["run_type"] == label
    assert writer.steps[-1]["result_json"]["run_type"] == label
    assert "session_id" in writer.steps[-1]["result_json"]


def test_a_failed_match_run_still_persists_its_run_type(agent_ns):
    writer = _finalize(agent_ns, agent_ns["MATCH_OPERATION"], success=False)
    assert writer.flushed[-1]["final_results_json"]["run_type"] == "Match Run"
    assert writer.steps[-1]["result_json"]["run_type"] == "Match Run"


def test_must_fail_an_implement_run_states_no_run_type(agent_ns):
    writer = _finalize(agent_ns, agent_ns["IMPLEMENT_OPERATION"])
    assert "run_type" not in writer.flushed[-1]["final_results_json"]
    assert "run_type" not in writer.steps[-1]["result_json"]


# F4. the real G2 and Q gates keep a user use case: the person wrote the text, so it has no Solution, Analytics Technique or owner to check
def test_the_real_g2_gates_keep_a_user_use_case(agent_ns):
    from a07_match_parity_test import TABLES, TEXT
    inst = make_inst(agent_ns)
    inst._record_gate_ledger = lambda *args, **kwargs: None
    card = agent_ns["inspire_candidate"](TEXT, "user", ref="r1", tables=TABLES, domain="Sales")
    assert inst._phaseG_run_quality_gates([card], COLUMNS) == [card]
    assert inst._phaseQ_run_integrity_gates([card], COLUMNS) == [card]
    generated = agent_ns["inspire_candidate"](TEXT, "generated", ref="r2", tables=TABLES, domain="Sales")
    assert inst._phaseG_run_quality_gates([generated], COLUMNS) == [], "a generated card with no Solution is still dropped"
