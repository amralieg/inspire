import json
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from a07_match_parity_test import make_inst  # noqa: E402

TABLES = [f"t{i:02d}" for i in range(12)]
COLUMNS = [("main", "sales", t, c, "string", "") for t in TABLES for c in ("id", f"{t}_value")]
LIKELY = {"main.sales.t03", "main.sales.t07", "main.sales.t09"}


class FakeAgent:
    def __init__(self):
        self.calls = []

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema=None, skip_cache=False):
        self.calls.append((step_name, prompt_vars))
        if step_name.startswith("MatchTables_"):
            names = [line[4:] for line in prompt_vars["schema_markdown"].splitlines() if line.startswith("### ")]
            return json.dumps({"pieces": [{"piece_no": 1, "evidence": [{"table": n} for n in names if n in LIKELY]}]})
        if step_name.startswith("MatchBreakdown_"):
            return json.dumps({"pieces": [{"piece_no": 1, "requirement": "weekly sales by region"}]})
        return json.dumps({"pieces": [{"piece_no": 1, "status": "matched", "confidence": 90, "evidence": []}]})


def test_a_typed_use_case_is_matched_to_a_table_shortlist_by_names_first_then_its_columns_are_examined(agent_ns):
    inst = make_inst(agent_ns)
    inst.business_name = "Example Co"
    inst.logger = type("L", (), {"info": staticmethod(lambda *a, **k: None), "warning": staticmethod(lambda *a, **k: None)})()
    inst.ai_agent = FakeAgent()
    inst._match_one(1, "Weekly sales by region", "", COLUMNS, "")
    by_step = {step: vars_ for step, vars_ in inst.ai_agent.calls}
    first = by_step["MatchTables_1_1"]["schema_markdown"]
    assert sorted(line[4:] for line in first.splitlines() if line.startswith("### ")) == sorted(f"main.sales.{t}" for t in TABLES), "round 1 shows every table name"
    assert "_value" not in first and "- id" not in first, "round 1 shows table names only, no columns"
    pieces = [v["schema_markdown"] for step, v in inst.ai_agent.calls if step.startswith("MatchPieces_")]
    assert pieces, "the columns of the shortlist are then examined"
    shown = {line[4:] for md in pieces for line in md.splitlines() if line.startswith("### ")}
    assert shown == LIKELY, "only the shortlisted tables reach the column step"
    assert all("_value" in md for md in pieces), "the column step shows the columns"
    assert [s for s, _ in inst.ai_agent.calls].index("MatchTables_1_1") < min(i for i, (s, _) in enumerate(inst.ai_agent.calls) if s.startswith("MatchPieces_"))
