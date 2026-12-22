"""REQ-585 owner ruling (1) and (7): the App-side classifier is the one first-pass classifier; the notebook LLM filter sees only
tables the App left unlabelled, and only behind runtime.app_table_labels. A planted reader that drops the App's labels is caught."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c37_applabels_test import CUSTOMERS, FILTER_DETAILS, LOGS, ORDERS, TMP, build, classifier, prompted, row, unpack  # noqa: E402,F401


def _rows():
    return [row("table", ORDERS, label="transactional"), row("table", TMP, label="technical"), row("table", LOGS, label="technical")]


def _check_llm_sees_only_unlabelled(obj):
    out = unpack(obj._filter_business_tables(FILTER_DETAILS))
    assert prompted(obj) == {CUSTOMERS}, prompted(obj)
    assert ORDERS in out["business"] and {TMP, LOGS} <= out["technical"]
    return out


def test_planted_reader_that_drops_the_app_labels_is_caught(agent_ns, monkeypatch):
    # The must-keep (labelled tables decide, only the unlabelled reach the LLM, flag off leaves all to the LLM) is c37_applabels_test.py test_1/test_2; this file adds only the planted reader.
    obj, _ = build(agent_ns, _rows(), responder=classifier({CUSTOMERS: ("BUSINESS", "MASTER")}))
    _check_llm_sees_only_unlabelled(obj)  # must keep: the real reader passes
    obj, _ = build(agent_ns, _rows(), responder=classifier({}))
    monkeypatch.setattr(type(obj), "_read_app_table_labels", lambda self: None)
    try:
        _check_llm_sees_only_unlabelled(obj)
    except AssertionError:
        return
    raise RuntimeError("the planted mutation was not caught")
