import threading
import time

from v130_evidence_test import Row, _deep_responder, _obj

DETAILS = [("main", "s", f"t{i}", "id", "bigint") for i in range(6)] + [("main", "s", f"t{i}", "name", "string") for i in range(6)]


def _tracking(state):
    lock = threading.Lock()

    def responder(statement):
        if statement.startswith("SELECT COUNT(*) AS n FROM `main`.`s`.`t"):
            with lock:
                state["now"] += 1
                state["max"] = max(state["max"], state["now"])
            time.sleep(0.05)
            with lock:
                state["now"] -= 1
            return [Row(n=10)]
        return _deep_responder(statement)
    return responder


def test_tables_are_profiled_in_parallel_and_all_profiles_land(agent_ns):
    state = {"now": 0, "max": 0}
    obj, _ = _obj(agent_ns, "Deep", _tracking(state))
    evidence = obj._collect_discovery_evidence(DETAILS)
    assert state["max"] > 1
    assert sorted(evidence["profiles"]) == sorted(f"main.s.t{i}" for i in range(6))


def test_parallelism_knob_of_one_keeps_profiling_serial(agent_ns, monkeypatch):
    state = {"now": 0, "max": 0}
    obj, _ = _obj(agent_ns, "Deep", _tracking(state))
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    monkeypatch.setitem(runtime, "deep_profile_parallelism", 1)
    obj._collect_discovery_evidence(DETAILS)
    assert state["max"] == 1
