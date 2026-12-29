import csv
import importlib.util
import json
import os
import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c37_applabels_test import CUSTOMERS, FILTER_DETAILS, LOGS, ORDERS, SESSION, TMP, build, classifier, details_for, prompted, row, unpack  # noqa: E402

LABELS_SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "bench6_labels.py"


def _labels_tool():
    spec = importlib.util.spec_from_file_location("bench6_labels_r585", LABELS_SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _csv(path, rows):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["table", "structure", "roles"])
        w.writeheader()
        w.writerows(rows)


def test_ruling_1_app_classifier_is_the_one_first_pass_and_the_llm_sees_only_unlabelled_tables(agent_ns):
    rows = [row("table", ORDERS, label="transactional"), row("table", TMP, label="technical"), row("table", LOGS, label="technical")]
    obj, spark = build(agent_ns, rows, responder=classifier({CUSTOMERS: ("BUSINESS", "MASTER")}))
    out = unpack(obj._filter_business_tables(FILTER_DETAILS))
    assert prompted(obj) == {CUSTOMERS}
    assert ORDERS in out["business"] and {TMP, LOGS} <= out["technical"]
    assert (obj.table_classification_status[ORDERS], obj.table_classification_status[CUSTOMERS]) == ("app", "llm")


def test_ruling_1_the_llm_filter_is_behind_runtime_app_table_labels_and_off_it_reads_no_labels(agent_ns):
    rows = [row("table", ORDERS, label="transactional"), row("table", TMP, label="technical"), row("table", LOGS, label="technical")]
    obj, spark = build(agent_ns, rows, flag=False)
    unpack(obj._filter_business_tables(FILTER_DETAILS))
    assert spark.label_reads() == []
    assert prompted(obj) == {ORDERS, CUSTOMERS, LOGS, TMP}


def test_ruling_4_gold_needs_two_labellers_over_every_table_and_refuses_a_missing_or_blank_label(agent_ns, tmp_path):
    lab = _labels_tool()
    n = 1000
    a = [{"table": f"c.s.t{i}", "structure": "master", "roles": "mapping"} for i in range(n)]
    pa, pb, gold = tmp_path / "a.csv", tmp_path / "b.csv", tmp_path / "gold.json"
    _csv(pa, a)
    _csv(pb, a)
    lab.write_gold(str(pa), str(pb), str(gold))
    assert len(json.loads(gold.read_text())["labels"]) == n
    blind = [dict(r) for r in a]
    blind[7]["structure"] = ""
    _csv(pb, blind)
    gold.unlink()
    try:
        lab.write_gold(str(pa), str(pb), str(gold))
    except ValueError as e:
        assert "c.s.t7" in str(e)
    else:
        raise AssertionError("gold was written with a table the second labeller left blank")
    assert not gold.exists()
    _csv(pb, a[:-1])
    try:
        lab.write_gold(str(pa), str(pb), str(gold))
    except ValueError as e:
        assert f"c.s.t{n - 1}" in str(e)
    else:
        raise AssertionError("gold was written with a table only one labeller labelled")


def test_ruling_7_prod_reference_table_is_never_a_subject_but_kept_as_join_context(agent_ns):
    ref = "main.sales.ref_status"
    details = FILTER_DETAILS + details_for((ref, [("code", "string"), ("label", "string")]))
    rows = [row("table", ORDERS, label="transactional"), row("table", CUSTOMERS, label="master"), row("table", ref, label="reference"),
            row("table", LOGS, label="technical"), row("table", TMP, label="technical")]
    obj, _ = build(agent_ns, rows)
    out = unpack(obj._filter_business_tables(details))
    assert ref not in out["business"] and ref not in out["technical"] and out["reference"] == {ref}
    assert {f"{d[0]}.{d[1]}.{d[2]}" for d in obj._reference_details_last} == {ref}
    assert obj.ai_agent.calls == []


def test_ruling_8_dev_exclusion_is_automatic_for_app_dev_rows_but_a_person_named_scope_is_kept(agent_ns):
    auto = [row("schema", "main.ops", env="dev"), row("table", ORDERS, label="transactional"), row("table", CUSTOMERS, label="master")]
    obj, _ = build(agent_ns, auto)
    out = unpack(obj._filter_business_tables(FILTER_DETAILS))
    assert {LOGS, TMP} <= out["technical"] and out["business"] == {ORDERS, CUSTOMERS}
    user = SimpleNamespace(session_id=SESSION, level="schema", object_fqn="main.ops", env="prod", label=None, confidence=None, source="user", labelled_at=None)
    tail = [row("table", ORDERS, label="transactional"), row("table", CUSTOMERS, label="master")]
    for head in ([row("schema", "main.ops", env="dev"), user], [user, row("schema", "main.ops", env="dev")]):
        obj, _ = build(agent_ns, head + tail, responder=classifier({LOGS: ("BUSINESS", "MASTER"), TMP: ("BUSINESS", "MASTER")}))
        out = unpack(obj._filter_business_tables(FILTER_DETAILS))
        assert {LOGS, TMP} <= out["business"]


def test_ruling_10_the_u2_u4_flags_ship_on_from_rc10_so_no_flag_is_off_by_default(agent_ns):
    rt = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    for flag in ("discover_elite_judge", "discover_best_of_best", "discover_review_dedup", "discover_goal_filter_second"):
        assert rt[flag] is True, flag
    assert rt["discover_domain_steps"]
    assert rt["app_table_labels"] is True
