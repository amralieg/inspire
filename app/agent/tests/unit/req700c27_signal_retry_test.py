"""REQ-700-c27 (REQ-413 R6): a column carrying a role (money, cost, approved flag, coordinate, case id) that no use case reads makes its
table get a targeted retry; naming the column in a use case clears it. Neutral fixture, no sample data names."""
import importlib.util
import os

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


def _retried(agent_ns, monkeypatch, ucs, with_gate=True):
    obj = _obj(agent_ns)
    calls = []

    def fake_batch(self, column_details, batch_id, **kwargs):
        calls.append({f"{c[0]}.{c[1]}.{c[2]}" for c in column_details})
        return []

    cls = agent_ns["DatabricksInspire"]
    monkeypatch.setattr(cls, "_process_batch_with_retry", fake_batch)
    monkeypatch.setattr(cls, "_generation_context", lambda self: {}, raising=False)
    monkeypatch.setattr(cls, "_plan_progress_batches", lambda self, *a, **k: None, raising=False)
    if not with_gate:  # planted fault: the signal-column gate finds nothing
        monkeypatch.setattr(cls, "_signal_column_gap_tables", lambda self, *a, **k: set())
    obj.processing_honesty.setdefault("total_batch_splits", 0)
    obj._retry_missing_table_coverage(ucs, _details(), include_business_catchall=True)
    return obj, set().union(*calls) if calls else set()


def test_unread_role_columns_flag_the_table_and_it_gets_the_retry(agent_ns, monkeypatch):
    obj, retried = _retried(agent_ns, monkeypatch, _ucs("Count each event_ts per site_label."))
    gaps = obj.signal_column_gaps
    assert DIM in gaps and {"latitude", "longitude", "unit_cost"} <= set(gaps[DIM]), gaps
    assert DIM in retried, "a table with unread role columns must get its targeted retry"


def test_naming_every_role_column_clears_the_gap_and_the_retry(agent_ns, monkeypatch):
    text = "Count event_ts per site_label with total_amount, unit_cost, is_approved, latitude, longitude and case_id."
    obj, retried = _retried(agent_ns, monkeypatch, _ucs(text))
    assert DIM not in obj.signal_column_gaps and FACT not in obj.signal_column_gaps
    assert DIM not in retried and FACT not in retried


def test_must_fail_a_gate_that_finds_nothing_leaves_the_table_without_its_retry(agent_ns, monkeypatch):
    obj, retried = _retried(agent_ns, monkeypatch, _ucs("Count each event_ts per site_label."), with_gate=False)
    assert DIM not in (getattr(obj, "signal_column_gaps", None) or {})
    assert DIM not in retried, "with the gate disabled the unread columns trigger no retry, which the must-keep case above rejects"
