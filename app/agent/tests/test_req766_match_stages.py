"""REQ-766: Match narrows tables by name with the model, then examines the columns of the final set, and scores 0-10."""
import json
import logging

COLS = [("main", "s", f"t{i}", f"col_{i}_{k}", "string", "") for i in range(30) for k in range(2)]


class Model:
    """Stub ai_agent.run_worker: name passes answer with the next table count from `counts`; pieces passes use `confidences`."""

    def __init__(self, counts=(8,), confidences=(90,)):
        self.calls, self.counts, self.confidences = [], list(counts), list(confidences)

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema, **kw):
        self.calls.append((step_name, worker_prompt_path, prompt_vars))
        if step_name.startswith("MatchBreakdown"):
            return json.dumps({"pieces": [{"piece_no": n, "requirement": f"r{n}"} for n in range(1, len(self.confidences) + 1)]})
        markdown = prompt_vars["schema_markdown"]
        tables = [line[4:] for line in markdown.splitlines() if line.startswith("### ")]
        if step_name.startswith("MatchTables"):
            return json.dumps({"pieces": [{"piece_no": 1, "evidence": [{"table": t} for t in tables[:self.counts.pop(0)]]}]})
        first = tables[0]
        column = [c for c in COLS if f"{c[0]}.{c[1]}.{c[2]}" == first][0][3]
        return json.dumps({"pieces": [{"piece_no": n, "evidence": [{"table": first, "columns": [column], "why": "w"}] if c else [],
                                       "confidence": c} for n, c in enumerate(self.confidences, 1)]})


def run(ns, model, columns=COLS):
    cls = ns["DatabricksInspire"]
    inst = cls.__new__(cls)
    inst.logger = logging.getLogger("req766")
    inst.business_name = "b"
    inst.ai_agent = model
    return inst._match_one(1, "uc", "desc", columns, "")


def test_table_names_pass_comes_before_columns(agent_ns):
    model = Model(counts=(8,))
    run(agent_ns, model)
    first, last = model.calls[0], model.calls[-1]
    assert first[0].startswith("MatchTables") and "col_0_0" not in first[2]["schema_markdown"] and "main.s.t29" in first[2]["schema_markdown"]
    assert last[0].startswith("MatchPieces") and last[1] == "MATCH_PIECES_PROMPT"
    assert last[2]["schema_markdown"].count("### ") <= 8 and "col_0_0" in last[2]["schema_markdown"]


def test_narrowing_repeats_until_set_fits(agent_ns):
    model = Model(counts=(20, 6))
    run(agent_ns, model)
    kinds = [c[0].split("_")[0] for c in model.calls]
    assert kinds == ["MatchTables"] * 2 + ["MatchBreakdown", "MatchPieces"]
    assert model.calls[1][2]["schema_markdown"].count("### ") == 20
    assert model.calls[3][2]["schema_markdown"].count("### ") == 6


def test_match_score_is_0_to_10(agent_ns):
    assert run(agent_ns, Model(counts=(8,), confidences=(100, 80, 0)))["inspire_match_score"] == 6
    assert run(agent_ns, Model(counts=(8,), confidences=(0,)))["inspire_match_score"] == 0
    assert run(agent_ns, Model(counts=(8,), confidences=(100,)))["inspire_match_score"] == 10


def test_match_score_reaches_the_tracking_row_the_results_page_reads(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    assert any(column == "inspire_match_score" for column, _key, _kind in cls._V130_TRACKING_FIELDS)
    assert cls._v130_tracking_value({"inspire_match_score": 0}, "inspire_match_score", "text") == "0"
    assert cls._v130_payload_fields({"inspire_match_score": 7})["inspire_match_score"] == 7
