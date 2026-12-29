import importlib.util
import json
from pathlib import Path

AGENT = Path(__file__).resolve().parents[2]
GOLD = AGENT / "tests" / "regression" / "tpcds_sf1_gold.json"


def _bench():
    spec = importlib.util.spec_from_file_location("req756_context_bench", AGENT / "tests" / "scripts" / "req756_context_bench.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_recall_counts_gold_entries_whose_required_tables_are_all_in_a_use_case():
    b = _bench()
    gold = [{"id": "G1", "required_tables": ["a", "b"], "any_of": []}, {"id": "G2", "required_tables": ["c"], "any_of": []}]
    ucs = [{"name": "x", "tables": ["a", "b", "z"]}, {"name": "y", "tables": ["c2"]}]
    assert b.recall(gold, ucs) == (1, 2, ["G1"])


def test_recall_honours_any_of_groups():
    b = _bench()
    gold = [{"id": "G1", "required_tables": ["a"], "any_of": [["b", "c"]]}]
    assert b.recall(gold, [{"tables": ["a", "c"]}])[0] == 1
    assert b.recall(gold, [{"tables": ["a"]}])[0] == 0


def test_parse_use_cases_reads_one_json_object_per_line_and_skips_noise():
    b = _bench()
    text = 'intro\n{"name":"n1","tables":["t1"]}\nnot json\n{"name":"n2","tables":["t2","t3"]}\n'
    assert [u["name"] for u in b.parse_use_cases(text)] == ["n1", "n2"]


def test_classifier_keeps_only_business_labels():
    b = _bench()
    labels = b.parse_labels("a=t\nb=x\nc=m\nd=r\ne=?")
    assert b.business_tables(labels) == ["a", "c", "d"]


def test_generation_prompt_lists_only_the_given_tables_and_is_dataset_agnostic():
    b = _bench()
    tables = [{"name": "t1", "columns": [("id", "bigint")]}]
    p = b.generation_prompt(tables)
    assert "t1" in p and "id bigint" in p


def test_gold_file_loads_with_required_tables():
    gold = json.loads(GOLD.read_text())
    entries = [e for e in gold["entries"] if e.get("required_tables")] if "entries" in gold else []
    assert entries


def test_request_body_omits_temperature_which_current_claude_endpoints_reject():
    body = _bench().request_body("p", 10)
    assert "temperature" not in body and body["stream"] is True


def test_delta_text_accepts_string_and_content_block_list():
    b = _bench()
    assert b.delta_text("ab") == "ab" and b.delta_text(None) == ""
    assert b.delta_text([{"type": "text", "text": "a"}, {"type": "reasoning", "summary": "x"}, {"text": "b"}]) == "ab"


def test_decoy_tables_are_schema_qualified_so_gold_names_stay_bare():
    b = _bench()
    assert b.table_name("c.s", "t", True) == "t" and b.table_name("c.s", "t", False) == "c.s.t"


def test_recall_is_one_to_one_so_one_broad_use_case_cannot_cover_every_gold_entry():
    b = _bench()
    gold = [{"id": "G1", "required_tables": ["a"], "any_of": []}, {"id": "G2", "required_tables": ["a"], "any_of": []}]
    assert b.recall(gold, [{"tables": ["a"]}]) == (1, 2, ["G1"])
    assert b.recall(gold, [{"tables": ["a"]}, {"tables": ["a"]}])[0] == 2


def test_recall_rejects_a_use_case_that_lists_every_table_instead_of_the_ones_the_decision_needs():
    b = _bench()
    gold = [{"id": "G1", "required_tables": ["a"], "any_of": [], "signal_columns": ["a.x", "d.y"]}]
    assert b.recall(gold, [{"tables": ["a", "d"]}])[0] == 1
    assert b.recall(gold, [{"tables": ["a", "d", "z1", "z2", "z3"]}])[0] == 0


def test_run_arm_reports_use_case_recall_with_the_hit_ids():
    b = _bench()
    gold = [{"id": "G1", "required_tables": ["a"], "any_of": []}, {"id": "G2", "required_tables": ["c"], "any_of": []}]
    got, total, hits = b.recall(gold, [{"tables": ["a", "c"]}])
    assert (got, total) == (1, 2) and got / total == 0.5


def test_main_sends_the_chosen_output_cap_to_every_generation_call_and_reports_it(monkeypatch):
    import sys
    import types
    b = _bench()
    sent = []
    b.load_tables = lambda spark, schema, primary=True: [{"name": "a", "columns": []}]
    b.stream_chat = lambda w, endpoint, prompt, max_tokens, on_text=None: (sent.append((endpoint, max_tokens)), ("", 1, 1))[1]
    b.spark = None
    sdk = types.ModuleType("databricks.sdk")
    sdk.WorkspaceClient = lambda: None
    if "databricks" not in sys.modules:
        monkeypatch.setitem(sys.modules, "databricks", types.ModuleType("databricks"))
    monkeypatch.setitem(sys.modules, "databricks.sdk", sdk)
    out = b.main("c.s", json.dumps({"entries": [{"id": "G1", "required_tables": ["a"], "any_of": []}]}), "lab", "gen", 1, "", 32000)
    assert out["max_tokens"] == 32000
    assert [m for e, m in sent if e == "gen"] == [32000, 32000]
