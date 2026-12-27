import os
import sys
import time

from v130_evidence_test import _deep_responder, _obj

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "agent"))


def test_results_record_time_to_first_use_case_against_the_345s_baseline(agent_ns):
    obj, _ = _obj(agent_ns, "Standard", _deep_responder)
    obj._run_started_at = time.time() - 400
    obj._emit_use_case_card({"No": "UC-1", "Name": "first"})
    ttfuc = obj._merge_run_outcome_into_results()["time_to_first_use_case"]
    assert ttfuc["baseline_seconds"] == 345 and 399 < ttfuc["seconds"] < 410
    assert ttfuc["delta_seconds"] == round(ttfuc["seconds"] - 345, 1)


def test_no_card_means_no_time_to_first_use_case(agent_ns):
    obj, _ = _obj(agent_ns, "Standard", _deep_responder)
    assert "time_to_first_use_case" not in obj._merge_run_outcome_into_results()



def test_an_instance_built_without_init_records_no_time_to_first_use_case_and_does_not_raise(agent_ns):
    obj, _ = _obj(agent_ns, "Standard", _deep_responder)
    assert "_run_started_at" not in obj.__dict__
    obj._emit_use_case_card({"No": "UC-1", "Name": "first"})
    assert "time_to_first_use_case" not in obj._merge_run_outcome_into_results()


def test_init_records_the_run_start_before_it_reads_any_widget(fresh_ns):
    class Stop(Exception):
        pass

    def stop(*_):
        raise Stop

    fresh_ns.update(spark=None, dbutils=None, inspire_priority_list=stop)
    cls = fresh_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    before = time.time()
    try:
        cls.__init__(obj)
    except Stop:
        pass
    assert before <= obj.__dict__["_run_started_at"] <= time.time()
