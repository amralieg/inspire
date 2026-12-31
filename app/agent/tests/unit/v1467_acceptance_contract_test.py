"""REQ-1467: generated use-case runs stopped without writing their outcome because the generator's acceptance rules, the settings
guard and inspire_write_result disagreed. The rules told Genie to name each acceptance threshold as a string (inspire_accepted keys,
not_applicable=, missed=), but (1) the guard counted only same-name variables as reads, so the threshold read through
inspire_accepted was 'unread' and the saved App value never reached it; (2) inspire_write_result refused the empty missed= a notebook
passes with accepted=True; (3) not_applicable= needs a recorded denominator that no rule told Genie to record."""
import types

import pytest

from v120_artifacts_support import FakeSpark

TABLE = "main.inspire.churn_out"
AUC = {"name": "min_auc", "kind": "number", "low": 0.5, "high": 1.0, "allowed": "0.5 to 1"}
ROW = {"name": "min_auc", "value": "0.9", "changed_by": "an owner", "changed_at": None, "text_value": None}
STEPS = ("def accept(auc):\n    return inspire_accepted({'min_auc': auc})\n\n"
         "def run_use_case():\n    return accept(0.7)\n")


def _frame():
    return types.SimpleNamespace(schema=types.SimpleNamespace(fields=[]), write=types.SimpleNamespace(
        mode=lambda *_a: types.SimpleNamespace(option=lambda *_b: types.SimpleNamespace(saveAsTable=lambda *_c: None))))


def _write(ns, **kw):
    seen = []
    ns["inspire_merge_run"] = lambda spark, table, stage, **given: seen.append(given) or 3
    ns["inspire_write_result"](_frame(), TABLE, spark_session=FakeSpark(), out=lambda *_a: None, **kw)
    return seen[0]


def _scope(ns, steps):
    scope = dict(ns, __name__="notebook")
    exec(compile(steps, "steps", "exec"), scope)
    return scope


def test_a_threshold_read_through_inspire_accepted_counts_as_read_by_the_settings_guard(fresh_ns):
    scope = _scope(fresh_ns, STEPS)
    assert scope["inspire_unread_settings"](scope, {"settings": [AUC], "settings_read": True}) == []
    unread = _scope(fresh_ns, "def run_use_case():\n    return {'status': 'written'}\n")
    assert unread["inspire_unread_settings"](unread, {"settings": [AUC], "settings_read": True}) == ["min_auc"]
    # a name only listed in not_applicable= is not a read: the value would change nothing
    listed = _scope(fresh_ns, "def run_use_case():\n    return {'na': ['min_auc']}\n")
    assert listed["inspire_unread_settings"](listed, {"settings": [AUC], "settings_read": True}) == ["min_auc"]


def test_a_saved_threshold_wins_in_inspire_accepted_when_the_notebook_holds_no_variable_for_it(fresh_ns):
    fresh_ns["min_auc"] = None
    del fresh_ns["min_auc"]
    fresh_ns["INSPIRE_SETTINGS_APPLIED"] = {}
    fresh_ns["inspire_apply_setting"](ROW, dict(AUC), fresh_ns, out=lambda *_a: None)
    assert fresh_ns["inspire_accepted"]({"min_auc": 0.7}) == (False, {"min_auc": 0.7})


def test_an_empty_missed_with_accepted_true_is_the_same_as_no_missed(fresh_ns):
    fresh_ns["INSPIRE_SETTINGS_APPLIED"] = {}
    for empty in ([], {}, None):
        given = _write(fresh_ns, accepted=True, missed=empty, passed=3)
        assert given["accepted"] is True
    with pytest.raises(ValueError, match="missed="):
        _write(fresh_ns, accepted=False, missed=[], passed=3)
    with pytest.raises(ValueError, match="takes missed= only with accepted=False"):
        _write(fresh_ns, accepted=True, missed={"min_auc": 0.5}, passed=3)


def test_not_applicable_still_needs_a_recorded_denominator(fresh_ns):
    fresh_ns["INSPIRE_SETTINGS_APPLIED"] = {"min_auc": "0.6"}
    with pytest.raises(ValueError, match="denominator is not recorded"):
        _write(fresh_ns, accepted=True, not_applicable=["min_auc"], passed=3)
    fresh_ns["inspire_record_denominator"]("positives", 0)
    assert _write(fresh_ns, accepted=True, not_applicable=["min_auc"], passed=3)["accepted"] is True


def test_the_rules_tell_genie_to_record_each_denominator_and_to_pass_the_verdict_unchanged(fresh_ns, agent_ns):
    rule = agent_ns["GENIE_NOT_APPLICABLE_RULE"]
    assert "inspire_record_denominator" in rule
    for key in {r[0] for r in fresh_ns["INSPIRE_DENOMINATOR_RULES"].values()}:
        assert f"`{key}`" in rule, key
    for name in fresh_ns["INSPIRE_DENOMINATOR_RULES"]:
        assert name in rule, name
    assert "never `missed=[]`" in rule
