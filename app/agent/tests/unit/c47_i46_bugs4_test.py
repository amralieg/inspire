"""C47-CUJ-A-L-SCANCACHE (REQ-803) and C47-CUJ-A-A26 (REQ-764/765): regression tests named by their walk-finding ids."""
import json
import time

from c33_match_test import _Spark as MatchSpark, _inputs, _inst, _piece, _report, _ts
from v250_scan_cache_conflict_test import CONFLICT, _Spark, _backend


def test_C47_CUJ_A_L_SCANCACHE_a_concurrent_merge_on_the_shared_scan_cache_does_not_kill_the_run(agent_ns, monkeypatch):
    waits = []
    monkeypatch.setattr(time, "sleep", waits.append)
    backend, spark = _backend(agent_ns, [CONFLICT])
    backend.cache_put(7, "c.s.t", "fp", {"rows": 1})
    assert spark.merges == 2 and len(waits) == 1


def test_C47_CUJ_A_A26_match_accept_keeps_the_match_score_on_the_accepted_use_case(agent_ns):
    report = _report(_piece(1, confidence=92), input_no=1, name="Churn watch")
    report["inspire_match_score"] = 7
    stored = {"input_no": 1, "verdict": "full", "confidence": 90, "report_json": json.dumps(report),
              "event_at": _ts(1)}
    spark = MatchSpark({"__inspire_match": [stored], "__inspire_match_input": _inputs(), "__inspire_match_decision": []})
    inst = _inst(agent_ns, spark, "accept")
    written = []
    inst._tracking_replace_session = lambda use_cases, chunk_size=500: written.append([dict(u) for u in use_cases])
    inst._run_match_mode()
    assert written[0][0]["inspire_match_score"] == 7
