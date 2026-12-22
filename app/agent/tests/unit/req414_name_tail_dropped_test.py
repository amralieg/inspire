import importlib.util
import os

_spec = importlib.util.spec_from_file_location("v120_gate_recalibration_test", os.path.join(os.path.dirname(__file__), "v120_gate_recalibration_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _run(agent_ns, name):
    corpus = _base.strong_corpus()[:1]
    corpus[0]["Name"] = name
    kept, _dropped = _base.make(agent_ns)._phaseQ5_decision_readiness(corpus, _base.SCHEMA)
    return kept[0]


def test_the_with_tail_is_dropped_and_the_name_is_not_flagged_for_it(agent_ns):
    uc = _run(agent_ns, "Detect Late Orders with Gradient Boosting")
    assert uc["Name"] == "Detect Late Orders"
    assert not any("deliverable_tail" in str(f) for f in uc.get("gate_flags") or [])


def test_a_name_without_a_tail_is_left_as_written(agent_ns):
    assert _run(agent_ns, "Detect Late Orders")["Name"] == "Detect Late Orders"


def test_a_with_that_leaves_under_two_words_is_kept_and_flagged(agent_ns):
    uc = _run(agent_ns, "Detect with Gradient Boosting")
    assert uc["Name"] == "Detect with Gradient Boosting"
    assert any("deliverable_tail" in str(f) for f in uc.get("gate_flags") or [])
