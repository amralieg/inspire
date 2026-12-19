"""A07 G2 part A (REQ-587, T-587-A-02): the agent reads the run plan the wizard saved.

Launch contract: the generation instructions carry ONE line "- RUN PLAN: <plan_id>". The agent loads plan_json from
<inspire_db>.__inspire_run_plans by plan_id AND session_id (parameterised SQL), validates it against run_plan.schema.json, exposes it as
self.run_plan, and writes status running / done / failed (+ updated_at, + job_run_id when known) around run().
The plan never reaches a prompt. Neutral fixtures only.
"""
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from v120_run_offline_smoke_test import _build, quiet_root_logger, _Writer  # noqa: E402,F401

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCHEMA_REPO = os.path.join(os.path.dirname(ROOT), "shared", "run_plan.schema.json")
SCHEMA_DRAFT = os.path.join(os.path.expanduser("~"), "claude", "inspire", "briefs", "req587_run_plan_schema_draft.json")  # until the repo schema lands
PLAN_ID = "plan-0001"
SESSION = 4242
TABLE = "insp_db.__inspire_run_plans"


def _schema():
    path = SCHEMA_REPO if os.path.exists(SCHEMA_REPO) else SCHEMA_DRAFT
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def _good_plan(**over):
    plan = {"plan_version": 1, "plan_id": PLAN_ID, "session_id": str(SESSION), "run_type": "Discover", "order": 1,
            "domain": "Sales", "core_tables": ["cat.sch.orders", "cat.sch.items"], "planned_at": "2026-11-29T10:00:00Z"}
    plan.update(over)
    return plan


class _Row(dict):
    def asDict(self):
        return dict(self)


class _Spark:
    """Records every sql(text, args) call; a SELECT on the plan table answers with `rows`."""

    def __init__(self, rows):
        self.rows = rows
        self.calls = []

    def sql(self, text, args=None):
        self.calls.append((" ".join(str(text).split()), dict(args or {})))
        outer = self

        class _Result:
            def collect(self_inner):
                return outer.rows if str(text).lstrip().upper().startswith("SELECT") else []

        return _Result()

    def selects(self):
        return [c for c in self.calls if c[0].upper().startswith("SELECT") and "__inspire_run_plans" in c[0]]

    def updates(self):
        return [c for c in self.calls if c[0].upper().startswith(("UPDATE", "MERGE")) and "__inspire_run_plans" in c[0]]


class _PlanWriter(_Writer):
    """The offline harness writer plus the G5 status call, recording every status the agent sets on its plan row."""

    def __init__(self):
        super().__init__()
        self.statuses = []
        self.run_plan = None

    def set_run_plan_status(self, status):
        assert status in ("running", "done", "failed")
        self.statuses.append(status)
        return True


def _statuses(obj):
    return obj.atomic_writer.statuses


def _obj(agent_ns, tmp_path, rows, with_line=True):
    obj = _build(agent_ns, tmp_path, "Good", {"Medium", "High", "Very High", "Ultra High"},
                 lambda uc_id: {"use_case_id": uc_id, "quality_label": "High", "quality_score": 4.0, "priority_score": 7.0,
                                "quality_summary": "Columns `id` and `amount` aggregated by store give the KPI that drives the outcome."})
    obj.spark = _Spark(rows)
    obj.atomic_writer = _PlanWriter()
    obj.inspire_database = "insp_db"
    obj._ensure_inspire_database_exists = lambda: None
    obj._create_tracking_table = lambda: None
    obj._load_feedback = lambda: None
    obj._attach_ailogs = lambda: None
    line = f"- RUN PLAN: {PLAN_ID}"
    obj.run_plan_id = agent_ns["inspire_run_plan_id"](f"Be brief.\n{line}\n") if with_line else None
    return obj


def _row(plan):
    return [_Row(plan_json=json.dumps(plan))]


def test_run_plan_line_parses_and_is_not_in_the_prompt_text(agent_ns):
    parse = agent_ns["inspire_run_plan_id"]
    assert parse(f"Focus on cost.\n- RUN PLAN: {PLAN_ID}\n- DOMAIN PIN: Sales") == PLAN_ID
    assert parse("Focus on cost.") is None and parse("") is None and parse(None) is None
    rendered = agent_ns["without_table_scope_directives"](f"Focus on cost.\n- RUN PLAN: {PLAN_ID}\nMore text")
    assert "RUN PLAN" not in rendered and PLAN_ID not in rendered
    assert "Focus on cost." in rendered and "More text" in rendered


def test_init_text_has_no_run_plan(agent_ns):
    """Check 2: the rendered generation-instructions text a prompt reads has no RUN PLAN."""
    prefixes = agent_ns["TABLE_SCOPE_DIRECTIVE_PREFIXES"]
    assert "- RUN PLAN: " in prefixes


def test_run_loads_plan_with_one_parameterised_select(agent_ns, tmp_path, quiet_root_logger):
    """Check 1."""
    obj = _obj(agent_ns, tmp_path, _row(_good_plan()))
    obj.run()
    selects = obj.spark.selects()
    assert len(selects) == 1
    text, args = selects[0]
    assert TABLE in text.replace("`", "")
    assert PLAN_ID in args.values() and str(SESSION) in [str(v) for v in args.values()]
    assert PLAN_ID not in text and str(SESSION) not in text, "ids must be bound, not interpolated"
    assert obj.run_plan["plan_id"] == PLAN_ID and obj.run_plan["core_tables"] == ["cat.sch.orders", "cat.sch.items"]


@pytest.mark.parametrize("name,rows", [
    ("missing row", []),
    ("session mismatch", _row(_good_plan(session_id="999"))),
    ("plan id mismatch", _row(_good_plan(plan_id="other"))),
    ("bad run_type", _row(_good_plan(run_type="Sprint"))),
    ("missing required", _row({k: v for k, v in _good_plan().items() if k != "core_tables"})),
    ("not json", [_Row(plan_json="{not json")]),
])
def test_invalid_plan_raises_before_any_llm_call_and_writes_failed(agent_ns, tmp_path, quiet_root_logger, name, rows):
    """Check 3."""
    obj = _obj(agent_ns, tmp_path, rows)
    with pytest.raises(Exception):
        obj.run()
    assert obj.ai_agent.calls == [], name
    assert _statuses(obj)[-1] == "failed", name


def test_schema_fixture_is_valid_for_the_good_plan():
    jsonschema = pytest.importorskip("jsonschema")
    jsonschema.validate(_good_plan(), _schema())


def test_normal_end_leaves_running_and_done_to_the_writer(agent_ns, tmp_path, quiet_root_logger):
    """Check 8, normal end: running and done are the G5 AtomicWriter's (initialize and finalize); run() adds no failed and no plan-table SQL
    of its own beyond the one SELECT (the updated_at UPDATE is G5's set_run_plan_status, covered in a07_concurrency_test)."""
    obj = _obj(agent_ns, tmp_path, _row(_good_plan()))
    obj.run()
    assert _statuses(obj) == []
    assert obj.spark.updates() == [] and len(obj.spark.selects()) == 1


def test_status_failed_on_unhandled_exit(agent_ns, tmp_path, quiet_root_logger):
    """Check 8, unhandled exit."""
    obj = _obj(agent_ns, tmp_path, _row(_good_plan()))

    def boom(*a, **kw):
        raise RuntimeError("boom")

    obj._get_business_context_from_llm = boom
    with pytest.raises(RuntimeError):
        obj.run()
    assert _statuses(obj) == ["failed"]


def test_agent_never_writes_app_owned_statuses(agent_ns, tmp_path, quiet_root_logger):
    obj = _obj(agent_ns, tmp_path, [])
    with pytest.raises(Exception):
        obj.run()
    written = set(_statuses(obj))
    assert written <= {"running", "done", "failed"}
    assert not written & {"planned", "deferred", "queued", "cancelled"}


def test_without_the_line_nothing_changes(agent_ns, tmp_path, quiet_root_logger):
    """Check 9 (must-keep): no RUN PLAN line, no plan-table SQL, run_plan stays None, same LLM call sequence as a base run."""
    base = _obj(agent_ns, tmp_path / "a", [], with_line=False)
    base.run()
    other = _obj(agent_ns, tmp_path / "b", [], with_line=False)
    other.run()
    assert not any("__inspire_run_plans" in c[0] for c in base.spark.calls) and base.run_plan is None and base.atomic_writer.statuses == []
    assert [c[0] for c in base.ai_agent.calls] == [c[0] for c in other.ai_agent.calls]
    assert base.ai_agent.calls, "the smoke run must reach the LLM"


def test_match_plan_with_a_typed_business_name_and_no_tables_is_usable(agent_ns, tmp_path, quiet_root_logger):
    """REQ-1484: the Match start writes the user's business name (several words) as domain and core_tables [] (a Match run has no tables);
    the agent used to reject it with 'domain must be one word; core_tables must be a list ... (at least one)'."""
    obj = _obj(agent_ns, tmp_path, _row(_good_plan(run_type="Match", domain="Walk Retail", core_tables=[])))
    obj.run()
    assert obj.run_plan_error == ""
    assert obj.run_plan["domain"] == "Walk Retail" and obj.run_plan["core_tables"] == []


def test_discover_plan_still_needs_one_word_domain_and_a_table(agent_ns, tmp_path, quiet_root_logger):
    for over in ({"domain": "Walk Retail"}, {"core_tables": []}):
        obj = _obj(agent_ns, tmp_path, _row(_good_plan(**over)))
        with pytest.raises(Exception):
            obj.run()
