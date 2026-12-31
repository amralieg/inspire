"""REQ-700-c27 (REQ-413 R6): a column carrying a role (money, cost, approved flag, coordinate, case id) that no use case reads makes its
table get a targeted retry; naming the column in a use case clears it. Neutral fixture, no sample data names."""
import importlib.util
import os

import pytest

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)

CAT, SCH = "cat", "sch"
FACT, DIM = f"{CAT}.{SCH}.event_log", f"{CAT}.{SCH}.site_list"
ROLE_COLS = ["total_amount", "unit_cost", "is_approved", "latitude", "longitude", "case_id"]


def _details():
    cols = {"event_log": ["event_ts", "site_ref", "total_amount"], "site_list": ["site_ref", "site_label", *ROLE_COLS[1:]]}
    return [(CAT, SCH, t, c, "double" if c in ("latitude", "longitude", "unit_cost", "total_amount") else "string", "")
            for t, cs in cols.items() for c in cs]


def _obj(agent_ns):
    cats = {FACT: "TRANSACTIONAL", DIM: "MASTER"}
    return _base._obj(agent_ns, data_category_map=cats, business_scores={FACT: 1.0, DIM: 1.0})


def _ucs(text):
    return [_base._uc([FACT, DIM], text=text)]


def _retried(agent_ns, monkeypatch, ucs, plant_fault=False):
    obj = _obj(agent_ns)
    calls = []

    def fake_batch(self, column_details, batch_id, **kwargs):
        calls.append({f"{c[0]}.{c[1]}.{c[2]}" for c in column_details})
        return []

    cls = agent_ns["DatabricksInspire"]
    monkeypatch.setattr(cls, "_process_batch_with_retry", fake_batch)
    monkeypatch.setattr(cls, "_generation_context", lambda self: {}, raising=False)
    monkeypatch.setattr(cls, "_plan_progress_batches", lambda self, *a, **k: None, raising=False)
    if plant_fault:  # planted fault inside the real gate: role detection finds no signal column, so _signal_column_gap_tables runs for real and flags nothing
        monkeypatch.setattr(cls, "_column_signals", lambda self, *a, **k: {"roles": {}})
        monkeypatch.setattr(cls, "_role_tokens", lambda self, *a, **k: [])
    obj.processing_honesty.setdefault("total_batch_splits", 0)
    obj._retry_missing_table_coverage(ucs, _details(), include_business_catchall=True)
    return obj, set().union(*calls) if calls else set()


def _assert_unread_role_columns_retried(obj, retried):
    gaps = obj.signal_column_gaps
    assert DIM in gaps and {"latitude", "longitude", "unit_cost"} <= set(gaps[DIM]), gaps
    assert DIM in retried, "a table with unread role columns must get its targeted retry"


def test_unread_role_columns_flag_the_table_and_it_gets_the_retry(agent_ns, monkeypatch):
    obj, retried = _retried(agent_ns, monkeypatch, _ucs("Count each event_ts per site_label."))
    _assert_unread_role_columns_retried(obj, retried)


def test_naming_every_role_column_clears_the_gap_and_the_retry(agent_ns, monkeypatch):
    text = "Count event_ts per site_label with total_amount, unit_cost, is_approved, latitude, longitude and case_id."
    obj, retried = _retried(agent_ns, monkeypatch, _ucs(text))
    assert DIM not in obj.signal_column_gaps and FACT not in obj.signal_column_gaps
    assert DIM not in retried and FACT not in retried


def test_must_fail_role_detection_broken_inside_the_real_gate_loses_the_flag_and_the_retry(agent_ns, monkeypatch):
    """The real _signal_column_gap_tables and _retry_missing_table_coverage run; only the role detection under them is broken.
    The must-keep assertions above must then fail, so the regression (unread role columns trigger no retry) cannot hide."""
    obj, retried = _retried(agent_ns, monkeypatch, _ucs("Count each event_ts per site_label."), plant_fault=True)
    with pytest.raises(AssertionError):
        _assert_unread_role_columns_retried(obj, retried)


def test_every_unread_role_column_money_cost_approved_coordinate_case_id_is_flagged_on_its_own_table(agent_ns, monkeypatch):
    obj, retried = _retried(agent_ns, monkeypatch, _ucs("Count each event_ts per site_label."))
    gaps = obj.signal_column_gaps
    assert "total_amount" in gaps[FACT], gaps
    assert {"unit_cost", "is_approved", "latitude", "longitude", "case_id"} <= set(gaps[DIM]), gaps
    assert {FACT, DIM} <= retried


def test_must_fail_each_role_column_named_alone_leaves_the_others_flagged(agent_ns, monkeypatch):
    for named in ("unit_cost", "is_approved", "latitude", "longitude", "case_id"):
        obj, _ = _retried(agent_ns, monkeypatch, _ucs(f"Count each event_ts per site_label with {named}."))
        assert named not in obj.signal_column_gaps.get(DIM, []), (named, obj.signal_column_gaps)
        assert set(obj.signal_column_gaps[DIM]) == {"unit_cost", "is_approved", "latitude", "longitude", "case_id"} - {named}, obj.signal_column_gaps
