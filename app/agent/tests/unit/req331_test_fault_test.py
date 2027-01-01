import time

import pytest

from v120_artifacts_support import make_inspire


@pytest.mark.parametrize("given", [{}, {"test_fault": False}])
def test_the_test_fault_flag_is_dropped_when_false_or_absent(agent_ns, given):
    spec, _errors = agent_ns["validate_implement_spec"](dict({"use_case_id": "N01-U01"}, **given))
    assert "test_fault" not in spec


def test_the_test_fault_flag_is_kept_when_true_and_refused_when_not_a_flag(agent_ns):
    assert agent_ns["validate_implement_spec"]({"use_case_id": "N01-U01", "test_fault": True})[0]["test_fault"] is True
    _spec, errors = agent_ns["validate_implement_spec"]({"use_case_id": "N01-U01", "test_fault": "yes"})
    assert any(e.startswith("test_fault must be true or false") for e in errors)


def _attempts(ns, monkeypatch, spec):
    monkeypatch.setattr(time, "sleep", lambda s: None)
    inst, calls, repairs = make_inspire(ns), [], []

    def one(target, key, inflight):
        calls.append(target.get("_implement_repair"))
        return "built"

    def repair(uc_id, step, error, message, attempt, history):
        repairs.append(message)
        return ns["implement_known_repair"](error, message)

    inst._implement_one_locked = one
    inst._implement_emit = lambda *a, **k: None
    inst._implement_update = lambda key, **fields: None
    inst._implement_notebook_undo = lambda uc_id, inflight: None
    inst._implement_stopped_fields = lambda key, inflight: {}
    inst._implement_failure_message = lambda error, known: str(error)
    inst._implement_repair = repair
    target = {"use_case_id": "N01-U01", "spec_json": dict({"use_case_id": "N01-U01"}, **spec)}
    return inst._implement_attempts(target, "N01-U01", (1, "N01-U01", 1)), calls, repairs


def test_the_fault_fails_only_the_first_attempt_and_the_repair_round_rebuilds_with_a_smaller_query(fresh_ns, monkeypatch):
    status, calls, repairs = _attempts(fresh_ns, monkeypatch, {"test_fault": True})
    assert status == "built"
    assert repairs == ["result too large"]
    assert len(calls) == 1 and calls[0]["kind"] == "smaller_query"


@pytest.mark.parametrize("spec", [{}, {"test_fault": False}, {"test_fault": "yes"}])
def test_without_the_flag_the_first_attempt_builds_with_no_repair_round(fresh_ns, monkeypatch, spec):
    status, calls, repairs = _attempts(fresh_ns, monkeypatch, spec)
    assert (status, calls, repairs) == ("built", [None], [])
